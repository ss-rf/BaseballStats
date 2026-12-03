from download_all import download_all
from build import build_all                              # ④
from radar import radar_all
from standings import teams_all
from transform import transform_all                           # ⑤

def main() -> None:
    print("=== 1/5 HTML を取得する")
    download_all()
    print("=== 2/5 CSV にまとめる")
    build_all()                                             # ⑥
    print("=== 3/5 JSON を出力する")
    transform_all()                                             # ⑦
    print("=== 4/5 レーダー用の JSON を出力する")   # ← 追加
    radar_all()
    print("=== 5/5 チーム成績の JSON を出力する")
    teams_all()
    print("完了")

if __name__ == "__main__":
    main()