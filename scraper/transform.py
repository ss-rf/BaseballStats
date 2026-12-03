from pathlib import Path
import re

import pandas as pd

COLUMNS = {
    # 共通
    "年度": "year", "球団コード": "team_code", "球団": "team", "リーグ": "league",
    "選手": "name", "試合": "games", "打": "bats", "投": "throws",
    # 打撃
    "打席": "pa", "打数": "ab", "得点": "runs", "安打": "hits", "二塁打": "doubles",
    "三塁打": "triples", "本塁打": "hr", "塁打": "tb", "打点": "rbi", "盗塁": "sb",
    "盗塁刺": "cs", "犠打": "sh", "犠飛": "sf", "四球": "bb", "故意四": "ibb",
    "死球": "hbp", "三振": "so", "併殺打": "gidp", "打率": "avg", "長打率": "slg",
    "出塁率": "obp",
    # 投球（安打・本塁打・四球・故意四・死球・三振は打撃と同じキーにする）
    "登板": "games", "勝利": "wins", "敗北": "losses", "セーブ": "saves",
    "ホールド": "holds", "ＨＰ": "hp", "完投": "cg", "完封勝": "sho",
    "無四球": "no_bb", "勝率": "win_pct", "打者": "bf", "投球回": "ip",
    "暴投": "wp", "ボーク": "balk", "失点": "runs_allowed", "自責点": "er",
    "防御率": "era",
    # 守備
    "刺殺": "po", "補殺": "a", "失策": "e", "併殺": "dp", "捕逸": "pb",
    "守備率": "fpct", "守備位置": "position", "盗塁阻止率": "cs_pct",
}

GAP_YEARS = 3   # 漢字を含まない名前は、この年数以内なら同じ選手

def convert_ip(ip: str) -> float:
    """投球回の表記を数値にする（"37.1" → 37.333…、"+" → 0.0）"""
    if ip == "+":                          # ① アウトなし
        return 0.0
    if "." in ip:
        whole, fraction = ip.split(".")        # ② 区切る
        return int(whole) + int(fraction) / 3   # ③ 1/3 回ずつ
    return float(ip)

def clean_pitching(df: pd.DataFrame) -> pd.DataFrame:
    """投手の ip と era を数値にする"""
    df["ip"] = df["ip"].apply(convert_ip)           # ④ 上の関数を全部の値に
    df["era"] = pd.to_numeric(df["era"], errors="coerce")   # ⑤
    return df

def load(kind: str) -> pd.DataFrame:
    """data/raw/{kind}.csv を読み、列名を英語にして返す"""
    df = pd.read_csv(f"data/raw/{kind}.csv")          # ① CSV を読む
    df = df.rename(columns=COLUMNS)                    # ② 列名を付け替える
    return df

def has_kanji(name: str) -> bool:
    """名前に漢字が含まれていれば True"""
    return re.search(r"[\u4e00-\u9fff]", name) is not None     # ① 見つかった？

def make_player_ids(dfs: list[pd.DataFrame]) -> pd.DataFrame:
    """(name, year) → player_id の対応表を作る"""
    pairs = pd.concat([df[["name", "year"]] for df in dfs]).drop_duplicates()
    records = []
    for name, group in pairs.groupby("name"):
        years = sorted(group["year"])
        start = years[0]          # 今の ID の最初の年度
        prev = years[0]           # 1 つ前に出てきた年度
        for year in years:
            if not has_kanji(name) and year - prev > GAP_YEARS:    # ② 空白が長すぎる
                start = year                                  # ③ 新しい ID を始める
            records.append({"name": name, "year": year, "player_id": f"{name}_{start}"})
            prev = year                                       # ④ 次の年のために覚えておく
    return pd.DataFrame(records)

def safe_div(a: pd.Series, b: pd.Series) -> pd.Series:
    """a ÷ b を計算する。b が 0 の行は NaN にする"""
    return a / b.where(b != 0)                                     # ①

def add_batting_metrics(df: pd.DataFrame) -> pd.DataFrame:
    """打撃の独自指標を追加する"""
    df["babip"] = safe_div(df["hits"] - df["hr"],
                           df["ab"] - df["so"] - df["hr"] + df["sf"])
    df["iso"] = safe_div(df["tb"] - df["hits"], df["ab"])
    df["k_pct"] = safe_div(df["so"], df["pa"])
    df["bb_pct"] = safe_div(df["bb"], df["pa"])                              # ②
    df["bb_k"] = safe_div(df["bb"], df["so"])                                # ③
    # wOBA（一般的な重みを使った近似値）
    singles = df["hits"] - df["doubles"] - df["triples"] - df["hr"]          # ①
    ubb = df["bb"] - df["ibb"]                                           # ②
    woba_num = (0.69 * ubb + 0.72 * df["hbp"] + 0.89 * singles
                + 1.27 * df["doubles"] + 1.62 * df["triples"] + 2.10 * df["hr"])
    woba_den = df["ab"] + df["bb"] - df["ibb"] + df["sf"] + df["hbp"]    # ③
    df["woba"] = safe_div(woba_num, woba_den)                                 # ④
    return df

def add_pitching_metrics(df: pd.DataFrame) -> pd.DataFrame:
    """投球の独自指標を追加する（df は clean_pitching 済みのもの）"""
    df["whip"] = safe_div(df["hits"] + df["bb"], df["ip"])
    df["k9"] = safe_div(df["so"] * 9, df["ip"])
    df["bb9"] = safe_div(df["bb"] * 9, df["ip"])                                 # ①
    df["k_bb"] = safe_div(df["so"], df["bb"])                                # ②

    # FIP: まず分子（定数を足す前の部分）を計算する
    df["fip_core"] = 13 * df["hr"] + 3 * (df["bb"] + df["hbp"]) - 2 * df["so"]

    # 年度・リーグごとの合計から、定数を求める
    lg = df.groupby(["year", "league"])[["er", "ip", "fip_core"]].sum().reset_index()   # ③
    lg["fip_const"] = lg["er"] * 9 / lg["ip"] - lg["fip_core"] / lg["ip"]

    # 定数を各投手の行にくっつけて、FIP を計算する
    df = df.merge(lg[["year", "league", "fip_const"]], on=["year", "league"], how="left")   # ④
    df["fip"] = safe_div(df["fip_core"], df["ip"]) + df["fip_const"]
    return df.drop(columns=["fip_core", "fip_const"])

def add_fielding_metrics(df: pd.DataFrame) -> pd.DataFrame:
    """守備の独自指標を追加する"""
    df["rf_g"] = safe_div(df["po"] + df["a"], df["games"])                                # ①
    return df

def make_players(ids: pd.DataFrame) -> pd.DataFrame:
    """選手の一覧（ID・名前・最初と最後の年度）を作る"""
    return ids.groupby("player_id").agg(
        name=("name", "first"),
        first_year=("year", "min"),                                # ② 一番小さい
        last_year=("year", "max"),                                 # ③ 一番大きい
    ).reset_index()

def save_json(df: pd.DataFrame, path: str) -> None:
    """表を JSON で保存する"""
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    df.round(3).to_json(path, orient="records", force_ascii=False)    # ④

def transform_all() -> None:
    batting = add_batting_metrics(load("batting"))
    pitching = add_pitching_metrics(clean_pitching(load("pitching")))
    fielding = add_fielding_metrics(load("fielding"))

    ids = make_player_ids([batting, pitching, fielding])
    for kind, df in [("batting", batting), ("pitching", pitching), ("fielding", fielding)]:
        df = df.merge(ids, on=["name", "year"], how="left")
        save_json(df, f"data/json/{kind}.json")
        print(kind, len(df))

    players = make_players(ids)
    save_json(players, "data/json/players.json")
    print("players", len(players))

if __name__ == "__main__":
    transform_all()