from download_all import download_all
from build import build_all                              # ④
from transform import transform_all                           # ⑤

def main() -> None:
    print("=== 1/3 HTML を取得する")
    download_all()
    print("=== 2/3 CSV にまとめる")
    build_all()                                             # ⑥
    print("=== 3/3 JSON を出力する")
    transform_all()                                             # ⑦
    print("完了")

if __name__ == "__main__":
    main()