export type Batter = {
  year: number;
  team_code: string;
  team: string;
  league: string;
  name: string;
  games: number;
  pa: number;
  ab: number;
  runs: number;
  hits: number;
  doubles: number;
  triples: number;
  hr: number;
  tb: number;
  rbi: number;
  sb: number;
  cs: number;
  sh: number;
  sf: number;
  bb: number;
  ibb: number;
  hbp: number;
  so: number;
  gidp: number;
  avg: number;
  slg: number;
  obp: number;
  bats: "右" | "左" | "両"; // ① "右" "左" "両" のどれか
  babip: number | null; // ② 0 で割る場合は null になる
  iso: number | null;
  k_pct: number | null;
  bb_pct: number | null;
  bb_k: number | null;
  player_id: string;
};

export type Pitcher = {
  year: number;
  team_code: string;
  team: string;
  league: string;
  name: string;
  games: number;
  wins: number;
  losses: number;
  saves: number;
  holds: number;
  hp: number;
  cg: number;
  sho: number;
  no_bb: number;
  win_pct: number;
  bf: number;
  ip: number;
  hits: number;
  hr: number;
  bb: number;
  ibb: number;
  hbp: number;
  so: number;
  wp: number;
  balk: number;
  runs_allowed: number;
  er: number;
  era: number | null;
  throws: "右" | "左";
  whip: number | null;
  k9: number | null;
  bb9: number | null;
  k_bb: number | null;
  fip: number | null;
  player_id: string;
};

export type Fielder = {
  year: number;
  team_code: string;
  team: string;
  league: string;
  name: string;
  games: number;
  po: number;
  a: number;
  e: number;
  dp: number;
  pb: number | null;
  fpct: number;
  throws: "右" | "左";
  position: string;
  cs_pct: number | null;
  rf_g: number;
  player_id: string;
};

// 表の 1 行に入っている値の種類
export type Row = Record<string, string | number | null>;

// 表の列の定義
export type Column<T> = {
  key: keyof T; // ① T の列名のどれか
  label: string; // 見出し
  digits?: number; // 小数の桁数（? は省略できるという意味）
  lowerIsBetter?: boolean; // ① 小さいほうが良い指標なら true
  link?: (row: T) => string; // ③ 行を受け取って、リンク先の URL を返す関数
  percent?: boolean; // ① true なら % で表示する
};

export type Player = {
  player_id: string;
  name: string;
  first_year: number;
  last_year: number;
};

// レーダーチャート用の 1 行（radar_batting.json / radar_pitching.json）
export type RadarRow = {
  player_id: string;
  name: string;
  year: number;
  team: string;
  league: string;
  [key: string]: string | number; // avg_pctl などの指標の列
};

export type Team = {
  year: number;
  league: string;
  rank: number;
  team_code: string;
  team: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  win_pct: number;
  runs: number;
  runs_allowed: number;
  run_diff: number;
  pyth_pct: number;
  pyth_wins: number;
  luck: number;
  franchise: string;
};

// 1 行 = 1 年度。球団の通しコード（"t" など）ごとに順位が入る
export type TeamRank = {
  year: number;
  [franchise: string]: number;
};

// 似ている選手の 1 組（similar_batting.json / similar_pitching.json）
export type Similar = {
  player_id: string;
  year: number;
  rank: number; // 1 が一番似ている
  sim_player_id: string;
  sim_name: string;
  sim_year: number;
  sim_team: string;
  distance: number;
};

// 選手のタイプ（types_batting.json / types_pitching.json）
export type PlayerType = {
  player_id: string;
  year: number;
  role?: "先発" | "リリーフ"; // 投手だけにある列（"先発" か "リリーフ"）                    // ①
  type: string;
};
