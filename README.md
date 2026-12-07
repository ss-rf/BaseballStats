# ⚾ BaseballStats

NPB（日本野球機構）公式サイトの個人成績・順位表を Python でスクレイピングし、pandas と scikit-learn で加工して、React + TypeScript のサイトで見られるようにした、プロ野球成績サイトです。2005〜2026 年のデータを扱います。

> **このサイトは公開していません。** NPB のサイトで掲載情報の二次利用・無断転載が禁止されているため、自分の PC 上（localhost）だけで動かしています。このリポジトリにはコードだけを置き、取得したデータは含めていません。

<!-- TODO: 操作の様子の GIF を docs/demo.gif に置く -->
![操作の様子](docs/demo.gif)

## できること

| 機能 | 内容 |
|---|---|
| ランキング | 年度・リーグ・打撃 / 投球 / 守備で切り替え、列の見出しで並べ替え。規定打席・規定投球回・守備位置で絞り込み |
| 独自指標 | NPB に載っていない指標を計算して表示（BABIP、ISO、K%、BB%、wOBA、WHIP、K/9、FIP、RF/G など） |
| 選手ページ | 選手名で検索し、年度ごとの成績表と推移グラフを表示 |
| 選手比較 | ランキングから 2〜3 人を選び、リーグ内のパーセンタイルをレーダーチャートで比較 |
| チーム分析 | 順位の推移グラフ、ピタゴラス勝率と実際の勝率の散布図、チーム成績の表 |
| 似た選手探し | 指標が近い選手を 5 人ずつ表示。KMeans で選手をタイプに分類（打者 5 タイプ、先発・リリーフ 4 タイプずつ） |

## スクリーンショット

<!-- TODO: 画面を撮って docs/ に置く -->

| ランキング | 選手ページ |
|---|---|
| ![ランキング](docs/ranking.png) | ![選手ページ](docs/player.png) |

| 選手比較 | チーム分析 |
|---|---|
| ![選手比較](docs/compare.png) | ![チーム分析](docs/teams.png) |

## 使った技術

| 分野 | 技術 |
|---|---|
| スクレイピング | Python 3.14、requests、BeautifulSoup4、lxml |
| データ加工 | pandas |
| 機械学習 | scikit-learn（StandardScaler、NearestNeighbors、KMeans） |
| 画面 | React 19、TypeScript、Vite、React Router、Recharts |
| 開発 | Git / GitHub、VS Code、ESLint |

## 構成

```mermaid
flowchart LR
    A[NPB 公式サイト] -->|requests<br>3 秒間隔・キャッシュ付き| B[data/html<br>HTML]
    B -->|BeautifulSoup<br>新旧 2 形式を解析| C[data/raw<br>CSV]
    C -->|pandas<br>整形・独自指標<br>scikit-learn| D[data/json<br>JSON]
    D -->|fetch| E[React + TypeScript<br>localhost で表示]
```

```
BaseballStats/
├── scraper/              # Python（取得・解析・加工）
│   ├── main.py           #   全部をまとめて実行する入口
│   ├── download.py       #   HTML の取得（キャッシュ・待ち時間つき）
│   ├── download_all.py   #   全年度・全球団の HTML を保存
│   ├── parse.py          #   HTML の解析（2025 年〜の新形式 / 2024 年までの旧形式）
│   ├── build.py          #   打撃・投球・守備の CSV にまとめる
│   ├── transform.py      #   整形・選手 ID・独自指標・JSON 出力
│   ├── radar.py          #   比較用のパーセンタイル
│   ├── standings.py      #   順位表・ピタゴラス勝率
│   └── similar.py        #   似た選手探し・タイプ分類
├── web/                  # React + TypeScript（Vite）
│   └── src/
│       ├── pages/        #   ランキング・選手・比較・チーム分析の画面
│       └── StatsTable.tsx #  打撃・投球・守備で共通の表（ジェネリクス）
├── data/                 # 取得したデータ（Git に含めない）
└── docs/                 # README 用の画像
```

## 工夫したところ

- **NPB にアクセスしすぎない**: 取得した HTML をファイルに保存し、2 回目からは保存したものを使います。解析を何度やり直しても NPB にはアクセスしません。取得するときは 3 秒ずつ間隔をあけています。
- **年度によって違うページの形式に対応**: 2025 年以降と 2024 年以前でページの HTML が大きく違うため、解析の関数を 2 種類用意しました（見出しの改行、左打ちの印、2 つのセルに分かれた投球回など）。
- **選手 ID がないデータで選手を見分ける**: NPB の球団別ページには選手 ID がないため、名前と年度から ID を作っています。漢字の名前は期限なしで同じ選手とし、カタカナの名前（外国人選手に多い）は 3 年以上空いたら別人とみなします。
- **計算は Python、表示は React**: 指標の計算、パーセンタイル、クラスタリングはすべて Python で行い、React は JSON を読んで表示するだけにしています。
- **表のコンポーネントを 1 つにまとめる**: 打撃・投球・守備・チームの表を、TypeScript のジェネリクスと列定義の型で 1 つのコンポーネント（`StatsTable`）にまとめました。
- **タイプに自動で名前を付ける**: KMeans のグループは番号しか持たないため、「盗塁が一番多いグループは機動力型」のようなルールで名前を付けています。

## 自分の PC で動かす手順

Windows（PowerShell）での手順です。Python 3.14 と Node.js 24 で動作を確認しています。

### 1. Python の準備

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r scraper/requirements.txt
```

### 2. データの取得と加工

プロジェクトのいちばん上のフォルダ（`BaseballStats`）で実行します。

```powershell
python scraper/main.py
```

初回は約 860 ページの HTML を 3 秒間隔で取得するため、**45 分ほどかかります**。2 回目からは保存済みの HTML を使うので、すぐに終わります。

### 3. サイトの起動

`web/public/data` から `data/json` を参照できるようにしてから、開発サーバーを起動します。

```powershell
New-Item -ItemType Junction -Path web\public\data -Target data\json
cd web
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開きます。

## 既知の制限

- 同じ名前の別の外国人選手が、1 人の選手としてまとまってしまう場合があります（例: 2005〜2006 年の「カブレラ」）。
- 似た選手探しとタイプ分類の対象は、打者は 200 打席以上、先発は 80 回以上、リリーフは 30 登板以上の年度だけです。

## データの出典

[NPB（日本野球機構）](https://npb.jp/)。取得したデータは、個人の学習とポートフォリオの用途だけに使っています。
