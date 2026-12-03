from io import StringIO

import pandas as pd

from parse import read_html

from transform import safe_div, save_json

YEARS = range(2005, 2027)
LEAGUES = {"c": "セントラル・リーグ", "p": "パシフィック・リーグ"}
STANDING_COLUMNS = ["team", "games", "wins", "losses", "draws"]

def parse_standings(html: str) -> pd.DataFrame:
    """順位表のページから 6 球団の表を取り出す（上から 1 位, 2 位, …）"""
    tables = pd.read_html(StringIO(html))           # ページ内の表を全部読む（リストになる）
    for t in tables:
        if t.shape[0] >= 6 and t.shape[1] >= 6:      # 6 行以上・6 列以上なら順位表
            if t.columns[0] != "チーム":                                   # ①
                t = t.iloc[1:]           # 古い形式: 見出しの行を捨てる      # ②
            t = t.iloc[:, :5]            # 左から 5 列だけ残す             # ③
            t.columns = STANDING_COLUMNS
            return t.reset_index(drop=True)
    raise ValueError("順位表が見つからない")

def build_standings() -> pd.DataFrame:
    """全年度・両リーグの順位表を 1 つの表にまとめる"""
    frames = []
    for year in YEARS:
        for code, league in LEAGUES.items():
            df = parse_standings(read_html(f"data/html/{year}/std_{code}.html"))
            df["year"] = year
            df["league"] = league
            df["rank"] = df.index + 1    # 0 始まりの行番号 → 順位      # ④
            frames.append(df)
    standings = pd.concat(frames, ignore_index=True)                     # ⑤

    # 「西 武 ライオンズ」「オリックス・バファローズ」→ 空白と「・」を消す
    standings["team"] = standings["team"].str.replace(r"[\s・]", "", regex=True)

    for col in ["games", "wins", "losses", "draws"]:
        standings[col] = standings[col].astype(int)   # 文字 → 整数     # ⑥
    return standings

def team_runs() -> pd.DataFrame:
    """選手の得点・失点を球団ごとに合計する"""
    batting = pd.read_json("data/json/batting.json")
    pitching = pd.read_json("data/json/pitching.json")

    runs = batting.groupby(["year", "team_code", "team"], as_index=False)["runs"].sum()        # ①
    allowed = pitching.groupby(["year", "team_code"], as_index=False)["runs_allowed"].sum()

    teams = runs.merge(allowed, on=["year", "team_code"])                                             # ②
    teams["team_key"] = teams["team"].str.replace(r"[\s・]", "", regex=True)   # 結び付け用の名前
    return teams

def add_team_metrics(df: pd.DataFrame) -> pd.DataFrame:
    """勝率・得失点差・ピタゴラス勝率を足す"""
    df["win_pct"] = safe_div(df["wins"], df["wins"] + df["losses"])                                # ③
    df["run_diff"] = df["runs"] - df["runs_allowed"]
    df["pyth_pct"] = safe_div(df["runs"] ** 2,
                              df["runs"] ** 2 + df["runs_allowed"] ** 2)                         # ④
    df["pyth_wins"] = df["pyth_pct"] * (df["wins"] + df["losses"])   # 得失点から見込まれる勝利数
    df["luck"] = df["wins"] - df["pyth_wins"]                        # 実際 − 見込み             # ⑤
    return df

# 球団コードが途中で変わった球団: 古いコード → 新しいコード
FRANCHISE = {"bs": "b", "yb": "db"}

TEAM_COLUMNS = ["year", "league", "rank", "team_code", "team", "games",
                "wins", "losses", "draws", "win_pct", "runs", "runs_allowed",
                "run_diff", "pyth_pct", "pyth_wins", "luck", "franchise"]

def teams_all() -> None:
    """順位表と得点・失点を合わせて、teams.json を出力する"""
    standings = build_standings().rename(columns={"team": "team_key"})                               # ⑥
    teams = standings.merge(team_runs(), on=["year", "team_key"])
    teams = add_team_metrics(teams)
    teams["franchise"] = teams["team_code"].replace(FRANCHISE)
    save_json(teams[TEAM_COLUMNS], "data/json/teams.json")
    print("teams", len(teams))

    # 順位推移のグラフ用: 1 行 = 1 年度、列 = 球団
    ranks = teams.pivot(index="year", columns="franchise", values="rank")
    save_json(ranks.reset_index(), "data/json/team_ranks.json")
    print("team_ranks", len(ranks))

if __name__ == "__main__":
    teams_all()