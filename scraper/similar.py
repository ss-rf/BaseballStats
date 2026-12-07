import pandas as pd
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from transform import save_json

# 似ているかを比べる指標（選手の「タイプ」を表すもの）
BATTING_FEATURES = ["avg", "ops", "iso", "bb_pct", "k_pct",
                    "sb_rate", "sh_rate", "hr_rate", "babip"]   # 記事と同じ 9 指標
PITCHING_FEATURES = ["k9", "bb9", "hr9", "whip", "era"]          # 先発・リリーフ共通
MIN_PA = 200            # 打者: 200 打席以上
MIN_STARTER_IP = 80     # 先発: 80 回以上
STARTER_IP_PER_G = 4    # 先発: 1 登板 4 回以上
MIN_RELIEVER_G = 30     # リリーフ: 30 登板以上
RELIEVER_IP_PER_G = 2   # リリーフ: 1 登板 2 回未満
CANDIDATES = 30   # 近い順に何人まで候補にするか（本人や同じ選手を除く前）
BATTING_TYPES = 5    # 打者を何グループに分けるか
PITCHING_TYPES = 4   # 先発・リリーフを、それぞれ何グループに分けるか

# グループに名前を付けるルール（上から順に、まだ名前のないグループの中で一番のところに付ける）
# (名前, 見る指標, "max" なら一番大きい / "min" なら一番小さい)
BATTING_RULES = [("機動力型", "sb_rate", "max"),
                 ("守備・犠打型", "sh_rate", "max"),
                 ("強打者", "ops", "max"),
                 ("パワー型・三振多", "k_pct", "max")]
BATTING_REST = "コンタクト安打型"      # 最後に残ったグループの名前
STARTER_RULES = [("エース型", "era", "min"),
                 ("制球型", "bb9", "min"),
                 ("被弾型", "hr9", "max")]
STARTER_REST = "粘投型"
RELIEVER_RULES = [("支配型", "k9", "max"),
                  ("不安定型", "era", "max"),
                  ("荒れ球型", "bb9", "max")]
RELIEVER_REST = "打たせて取る型"

def batting_features() -> pd.DataFrame:
    """200 打席以上の打者に、記事と同じ 4 つの指標を足して返す"""
    df = pd.read_json("data/json/batting.json")
    df = df[df["pa"] >= MIN_PA].copy()
    df["ops"] = df["obp"] + df["slg"]
    df["sb_rate"] = df["sb"] / df["pa"]       # 1 打席あたりの盗塁
    df["sh_rate"] = df["sh"] / df["pa"]     # 1 打席あたりの犠打                     # ①
    df["hr_rate"] = df["hr"] / df["pa"]       # 1 打席あたりの本塁打
    return df.reset_index(drop=True)

def load_pitching() -> pd.DataFrame:
    """投手の表に、1 登板あたりの投球回と HR/9 を足して返す"""
    df = pd.read_json("data/json/pitching.json")
    df["ip_per_g"] = df["ip"] / df["games"]
    df["hr9"] = df["hr"] * 9 / df["ip"]    # 9 回あたりの被本塁打（K/9 と同じ考え方）  # ②
    return df

def starter_features() -> pd.DataFrame:
    """先発（80 回以上・1 登板 4 回以上）を返す"""
    df = load_pitching()
    df = df[(df["ip"] >= MIN_STARTER_IP) & (df["ip_per_g"] >= STARTER_IP_PER_G)].copy()
    df["role"] = "先発"
    return df.reset_index(drop=True)

def reliever_features() -> pd.DataFrame:
    """リリーフ（30 登板以上・1 登板 2 回未満）を返す"""
    df = load_pitching()
    df = df[(df["games"] >= MIN_RELIEVER_G) & (df["ip_per_g"] < RELIEVER_IP_PER_G)].copy() 
    df["role"] = "リリーフ"
    return df.reset_index(drop=True)

def find_similar(df: pd.DataFrame, features: list[str], k: int = 5) -> pd.DataFrame:
    """各選手に似ている選手を k 人ずつ探す（1 行 = 1 組）"""
    # ① 大きさをそろえる（平均 0、ばらつき 1 に変換）
    X = StandardScaler().fit_transform(df[features])

    # ② 近い順に CANDIDATES 人を探す
    nn = NearestNeighbors(n_neighbors=CANDIDATES).fit(X)
    distances, indices = nn.kneighbors(X)

    # 「何行目の選手」と「何行目の選手」が、どれだけ近いかの表にする
    rows = []
    for i in range(len(df)):
        for dist, j in zip(distances[i], indices[i]):
            rows.append({"row": i, "sim_row": j, "distance": dist})
    pairs = pd.DataFrame(rows)

    # ③ 行番号に、選手の情報をくっつける
    info = df[["player_id", "name", "year", "team"]]
    pairs = pairs.join(info, on="row")                         # 本人の情報
    pairs = pairs.join(info.add_prefix("sim_"), on="sim_row")  # 似た選手の情報（列名に sim_ を付ける）

    pairs = pairs[pairs["player_id"] != pairs["sim_player_id"]]       # 本人を除く          # ①
    pairs = pairs.drop_duplicates(["row", "sim_player_id"])                       # 同じ選手は 1 回だけ  # ②
    pairs = pairs.groupby("row").head(k).copy()                       # 上から k 人          # ③
    pairs["rank"] = pairs.groupby("row").cumcount() + 1               # 1, 2, 3, …          # ④
    return pairs[["player_id", "year", "rank", "sim_player_id", "sim_name",
                  "sim_year", "sim_team", "distance"]]

def add_types(df: pd.DataFrame, features: list[str], n_types: int) -> pd.DataFrame:
    """KMeans で選手をグループに分け、type_id 列（0, 1, 2, …）を足す"""
    X = StandardScaler().fit_transform(df[features])        # 大きさをそろえる（似た選手探しと同じ）
    kmeans = KMeans(n_clusters=n_types, n_init=10, random_state=0)             # ①
    df["type_id"] = kmeans.fit_predict(X)                   # 各選手のグループ番号
    return df

def describe_types(df: pd.DataFrame, features: list[str]) -> None:
    """グループごとの指標の平均と人数を表示する（名前を付けるため）"""
    summary = df.groupby("type_id")[features].mean().round(3)                  # ②
    summary["n"] = df["type_id"].value_counts()             # グループの人数
    print(summary.to_string())
    print()

def name_types(df: pd.DataFrame, features: list[str], rules: list, rest_name: str) -> pd.DataFrame:
    """グループの平均を見て、ルールの順に名前を付け、type 列を足す"""
    summary = df.groupby("type_id")[features].mean()     # グループごとの平均（1 行 = 1 グループ）
    names = {}                                            # {type_id: 名前}
    for name, column, how in rules:
        left = summary.drop(index=list(names))            # まだ名前のないグループだけ残す  # ①
        if how == "max":
            type_id = left[column].idxmax()                 # 一番大きい行の type_id        # ②
        else:
            type_id = left[column].idxmin()                 # 一番小さい行の type_id        # ③
        names[type_id] = name
    for type_id in summary.index:                         # 残ったグループに rest_name
        if type_id not in names:
            names[type_id] = rest_name
    df["type"] = df["type_id"].map(names)                # 番号を名前に置き換える        # ④
    return df

def similar_all() -> None:
    """似た選手を計算して JSON を出力する"""
    batters = batting_features()
    similar_batting = find_similar(batters, BATTING_FEATURES)
    save_json(similar_batting, "data/json/similar_batting.json")
    print("similar_batting", len(similar_batting))

    batters = add_types(batters, BATTING_FEATURES, BATTING_TYPES)
    batters = name_types(batters, BATTING_FEATURES, BATTING_RULES, BATTING_REST)
    save_json(batters[["player_id", "year", "type"]], "data/json/types_batting.json")
    print(batters["type"].value_counts().to_string())

    starters = starter_features()
    relievers = reliever_features()
    similar_pitching = pd.concat([find_similar(starters, PITCHING_FEATURES),
                                  find_similar(relievers, PITCHING_FEATURES)])          # ④
    save_json(similar_pitching, "data/json/similar_pitching.json")
    print("similar_pitching", len(similar_pitching))

    starters = add_types(starters, PITCHING_FEATURES, PITCHING_TYPES)
    starters = name_types(starters, PITCHING_FEATURES, STARTER_RULES, STARTER_REST)
    relievers = add_types(relievers, PITCHING_FEATURES, PITCHING_TYPES)
    relievers = name_types(relievers, PITCHING_FEATURES, RELIEVER_RULES, RELIEVER_REST)
    types_pitching = pd.concat([starters, relievers])[["player_id", "year", "role", "type"]]
    save_json(types_pitching, "data/json/types_pitching.json")
    print(types_pitching[["role", "type"]].value_counts().to_string())

if __name__ == "__main__":
    similar_all()