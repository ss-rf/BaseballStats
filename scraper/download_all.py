from download import download
from teams import get_team_codes

PREFIXES = ["idb1", "idp1", "idf1"]   # 打撃・投球・守備
LEAGUE_CODES = ["c", "p"] # セ・パ（順位表のファイル名に使う）

def save_page(year: int, name: str) -> None:
    """NPB の stats ページを 1 枚保存する（保存済みなら何もしない）"""
    url = f"https://npb.jp/bis/{year}/stats/{name}"
    path = f"data/html/{year}/{name}"
    try:
        download(url, path)
        print("OK", year, name)
    except Exception as e:
        print("NG", url, e)

def download_year(year: int) -> None:
    """その年の全球団 × 3 種類の HTML を保存する"""
    codes = get_team_codes(year)                           # ① 球団コードの一覧
    for team in codes:
        for prefix in PREFIXES:                      # ② 3 種類を回す
            save_page(year, f"{prefix}_{team}.html")

    for league in LEAGUE_CODES:
        save_page(year, f"std_{league}.html")

def download_all() -> None:                                  # ①
    """全年度の HTML を保存する"""
    for year in range(2005, 2027):
        download_year(year)

if __name__ == "__main__":
    download_all()                                           # ②