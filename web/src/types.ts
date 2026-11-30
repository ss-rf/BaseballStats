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
  bats: "右"|"左"|"両";            // ① "右" "左" "両" のどれか
  babip: number | null;           // ② 0 で割る場合は null になる
  iso: number | null;
  k_pct: number | null;
  bb_pct: number | null;
  bb_k: number | null;
  player_id: string;
};