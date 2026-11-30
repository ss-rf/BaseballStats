import type { Batter, Pitcher, Column } from "./types";
import StatsTable from "./StatsTable";
import { useEffect, useState } from "react";

// 2026, 2025, ..., 2005 の配列を作る
const YEARS = Array.from({ length: 2026 - 2005 + 1 }, (_, i) => 2026 - i);
const LEAGUES = ["セントラル・リーグ", "パシフィック・リーグ"];

const BATTING_COLUMNS: Column<Batter>[] = [
  { key: "name", label: "選手" },
  { key: "team", label: "球団" },
  { key: "games", label: "試合" },
  { key: "pa", label: "打席" },
  { key: "avg", label: "打率", digits: 3 },
  { key: "hr", label: "本塁打" },
  { key: "rbi", label: "打点" },
  { key: "babip", label: "BABIP", digits: 3 },
];

const PITCHING_COLUMNS: Column<Pitcher>[] = [
  { key: "name", label: "選手" },
  { key: "team", label: "球団" },
  { key: "games", label: "登板" },
  { key: "wins", label: "勝" },
  { key: "losses", label: "敗", lowerIsBetter: true },
  { key: "saves", label: "S" },
  { key: "ip", label: "投球回", digits: 1 },
  { key: "so", label: "奪三振" },
  { key: "era", label: "防御率", digits: 2, lowerIsBetter: true },            // ④
  { key: "whip", label: "WHIP", digits: 2, lowerIsBetter: true },
  { key: "k9", label: "K/9", digits: 2 },
  { key: "fip", label: "FIP", digits: 2, lowerIsBetter: true },
];

// その年度の 1 チームの試合数
function teamGames(year: number): number {
  if (year <= 2006) return 146;
  if (year <= 2014) return 144;          // ①
  if (year === 2020) return 120;
  return 143;
}

type Kind = "batting" | "pitching";

function App() {
  const [batters, setBatters] = useState<Batter[]>([]);
  const [year, setYear] = useState(2026);
  const [league, setLeague] = useState(LEAGUES[0]);

  const [qualified, setQualified] = useState(true);       // true なら規定打席以上だけ
  const minPa = Math.round(teamGames(year) * 3.1);          // ② 四捨五入

  const [pitchers, setPitchers] = useState<Pitcher[]>([]);
  const [kind, setKind] = useState<Kind>("batting");
  const minIp = teamGames(year);                                             // ⑤ 規定投球回

  useEffect(() => {
    fetch("/data/batting.json")
      .then((res) => res.json())
      .then((data: Batter[]) => setBatters(data));
    fetch("/data/pitching.json")
      .then((res) => res.json())
      .then((data: Pitcher[]) => setPitchers(data));
  }, []);

  const batterRows = batters.filter(
    (b) => b.year === year && b.league === league && (!qualified || b.pa >= minPa)
  );
  const pitcherRows = pitchers.filter(
    (p) => p.year === year && p.league === league && (!qualified || p.ip >= minIp)   // ⑥
  );

  return (
    <main>
      <h1>プロ野球成績</h1>

      <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
        <option value="batting">打撃</option>
        <option value="pitching">投球</option>
      </select>

      <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
        {YEARS.map((y) => (
          <option key={y} value={y}>{y}年</option>
        ))}
      </select>

      <select value={league} onChange={(e) => setLeague(e.target.value)}>         {/* ② */}
        {LEAGUES.map((l) => (
          <option key={l} value={l}>{l}</option>
        ))}
      </select>

      <label>
      <input
        type="checkbox"
        checked={qualified}
        onChange={(e) => setQualified(e.target.checked)}        // ④
      />
      {kind === "batting" ? `規定打席以上（${minPa} 打席）` : `規定投球回以上（${minIp} 回）`}
    </label>

      <p>{kind === "batting" ? batterRows.length : pitcherRows.length} 人</p>

      {kind === "batting" ? (
        <StatsTable
          key="batting"
          rows={batterRows}
          columns={BATTING_COLUMNS}
          rowKey={(b) => `${b.player_id}-${b.team_code}`}
          defaultSortKey="avg"
        />
      ) : (
        <StatsTable
          key="pitching"
          rows={pitcherRows}
          columns={PITCHING_COLUMNS}
          rowKey={(p) => `${p.player_id}-${p.team_code}`}
          defaultSortKey="era"
        />
      )}
    </main>
  );
}

export default App;