from download_all import download_all
from build import build_all                              # ④
from radar import radar_all
from transform import transform_all                           # ⑤

def main() -> None:
    print("=== 1/4 HTML を取得する")
    download_all()
    print("=== 2/4 CSV にまとめる")
    build_all()                                             # ⑥
    print("=== 3/4 JSON を出力する")
    transform_all()                                             # ⑦
    print("=== 4/4 レーダー用の JSON を出力する")   # ← 追加
    radar_all()
    print("完了")

if __name__ == "__main__":
    main()