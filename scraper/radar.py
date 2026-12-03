import pandas as pd

from transform import save_json

# レーダーチャートに使う指標（True = 小さいほど良い）
BATTING_RADAR = {"avg": False, "iso": False, "bb_pct": False,
                 "k_pct": True, "sb": False, "woba": False}           # ①
PITCHING_RADAR = {"era": True, "fip": True, "whip": True,
                  "k9": False, "bb9": True, "ip": False}             # ②

# JSON に残す列（選手を見分けるための情報）
KEEP = ["player_id", "name", "year", "team", "league"]

def team_games(year: int) -> int:
    """その年度の 1 チームの試合数"""
    if year <= 2006:
        return 146                                   # ①
    if year <= 2014:
        return 144
    if year == 2020:
        return 120
    return 143

def qualified_batters(df: pd.DataFrame) -> pd.DataFrame:
    """規定打席に達した打者だけを返す"""
    min_pa = (df["year"].apply(team_games) * 3.1).round()   # ②
    return df[df["pa"] >= min_pa].copy()                # ③

def qualified_pitchers(df: pd.DataFrame) -> pd.DataFrame:
    """規定投球回に達した投手だけを返す"""
    min_ip = df["year"].apply(team_games)
    return df[df["ip"] >= min_ip].copy()            # ④

def add_percentiles(df: pd.DataFrame, metrics: dict[str, bool]) -> pd.DataFrame:
    """年度・リーグの中での順位を 0〜100 にした列（〇〇_pctl）を足す"""
    groups = df.groupby(["year", "league"])
    for col, lower_is_better in metrics.items():
        df[f"{col}_pctl"] = groups[col].rank(pct=True, ascending=not lower_is_better) * 100
        df[f"{col}_rank"] = groups[col].rank(method="min", ascending=lower_is_better)       # ②
    df["n"] = groups["player_id"].transform("size")                              # ③
    return df

def make_radar(df: pd.DataFrame, metrics: dict[str, bool]) -> pd.DataFrame:
    """パーセンタイルを足して、必要な列だけにする"""
    df = add_percentiles(df, metrics)
    pctl_cols = [f"{col}_pctl" for col in metrics]
    rank_cols = [f"{col}_rank" for col in metrics]                                # ④
    return df[KEEP + ["n"] + list(metrics) + pctl_cols + rank_cols]

def radar_all() -> None:
    """規定到達者のパーセンタイルを計算して JSON を出力する"""
    batting = pd.read_json("data/json/batting.json")
    pitching = pd.read_json("data/json/pitching.json")

    radar_batting = make_radar(qualified_batters(batting), BATTING_RADAR)
    radar_pitching = make_radar(qualified_pitchers(pitching), PITCHING_RADAR)

    save_json(radar_batting, "data/json/radar_batting.json")
    save_json(radar_pitching, "data/json/radar_pitching.json")
    print("radar_batting", len(radar_batting))
    print("radar_pitching", len(radar_pitching))

if __name__ == "__main__":
    radar_all()