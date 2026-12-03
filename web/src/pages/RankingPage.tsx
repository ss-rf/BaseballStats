import type { Batter, Pitcher, Column, Fielder } from "../types";
import StatsTable from "../StatsTable";
import PlayerSearch from "./PlayerSearch";
import { useEffect, useState } from "react";
import {Link} from "react-router";

// 2026, 2025, ..., 2005 の配列を作る
const YEARS = Array.from({ length: 2026 - 2005 + 1 }, (_, i) => 2026 - i);
const LEAGUES = ["セントラル・リーグ", "パシフィック・リーグ"];

const BATTING_COLUMNS: Column<Batter>[] = [
  {
    key: "name",
    label: "選手",
    link: (r) => `/players/${encodeURIComponent(r.player_id)}`,
  }, // ④
  { key: "team", label: "球団" },
  { key: "games", label: "試合" },
  { key: "pa", label: "打席" },
  { key: "avg", label: "打率", digits: 3 },
  { key: "hr", label: "本塁打" },
  { key: "rbi", label: "打点" },
  { key: "sb", label: "盗塁" },
  { key: "obp", label: "出塁率", digits: 3 },
  { key: "slg", label: "長打率", digits: 3 },
  { key: "iso", label: "ISO", digits: 3 },
  { key: "babip", label: "BABIP", digits: 3 },
  { key: "k_pct", label: "K%", digits: 1, percent: true, lowerIsBetter: true }, // ⑤
  { key: "bb_pct", label: "BB%", digits: 1, percent: true },
  { key: "bb_k", label: "BB/K", digits: 2 },
];

const PITCHING_COLUMNS: Column<Pitcher>[] = [
  {
    key: "name",
    label: "選手",
    link: (r) => `/players/${encodeURIComponent(r.player_id)}`,
  }, // ④
  { key: "team", label: "球団" },
  { key: "games", label: "登板" },
  { key: "wins", label: "勝" },
  { key: "losses", label: "敗", lowerIsBetter: true },
  { key: "saves", label: "S" },
  { key: "holds", label: "H" },
  { key: "ip", label: "投球回", digits: 1 },
  { key: "so", label: "奪三振" },
  { key: "era", label: "防御率", digits: 2, lowerIsBetter: true }, // ④
  { key: "whip", label: "WHIP", digits: 2, lowerIsBetter: true },
  { key: "k9", label: "K/9", digits: 2 },
  { key: "bb9", label: "BB/9", digits: 2, lowerIsBetter: true },
  { key: "k_bb", label: "K/BB", digits: 2 },
  { key: "fip", label: "FIP", digits: 2, lowerIsBetter: true },
];

// その年度の 1 チームの試合数
function teamGames(year: number): number {
  if (year <= 2006) return 146;
  if (year <= 2014) return 144; // ①
  if (year === 2020) return 120;
  return 143;
}

type Kind = "batting" | "pitching" | "fielding"; // ① 守備を追加

const POSITIONS = ["捕手", "一塁手", "二塁手", "三塁手", "遊撃手", "外野手"];

const FIELDING_COLUMNS: Column<Fielder>[] = [
  {
    key: "name",
    label: "選手",
    link: (r) => `/players/${encodeURIComponent(r.player_id)}`,
  }, // ④
  { key: "team", label: "球団" },
  { key: "games", label: "試合" },
  { key: "po", label: "刺殺" },
  { key: "a", label: "補殺" },
  { key: "e", label: "失策", lowerIsBetter: true }, // ② 少ないほうが良い
  { key: "dp", label: "併殺" },
  { key: "fpct", label: "守備率", digits: 3 },
  { key: "rf_g", label: "RF/G", digits: 2 },
];

// 捕手用: 守備の列 ＋ 捕手だけの 2 列
const CATCHER_COLUMNS: Column<Fielder>[] = [
  ...FIELDING_COLUMNS, // ③
  { key: "pb", label: "捕逸", lowerIsBetter: true },
  { key: "cs_pct", label: "盗塁阻止率", digits: 3 },
];
function RankingPage() {
  const [batters, setBatters] = useState<Batter[]>([]);
  const [year, setYear] = useState(2026);
  const [league, setLeague] = useState(LEAGUES[0]);

  const [qualified, setQualified] = useState(true); // true なら規定打席以上だけ
  const minPa = Math.round(teamGames(year) * 3.1); // ② 四捨五入

  const [pitchers, setPitchers] = useState<Pitcher[]>([]);
  const [kind, setKind] = useState<Kind>("batting");
  const minIp = teamGames(year); // ⑤ 規定投球回

  const [fielders, setFielders] = useState<Fielder[]>([]);
  const [position, setPosition] = useState(POSITIONS[4]); // 最初は遊撃手
  const minGames = teamGames(year) * (position === "捕手" ? 1 / 2 : 2 / 3); // ④

  const [selected, setSelected] = useState<string[]>([]); // 比較する選手の ID
  const canCompare = qualified && kind !== "fielding";

  function toggle(id: string){
    if(selected.includes(id)){
      setSelected(selected.filter((s) => s !== id));
    } else if(selected.length < 3){
      setSelected([...selected, id])
    }
  }

  const compareUrl = `/compare?kind=${kind}&year=${year}&ids=${encodeURIComponent(selected.join(","))}`;

  useEffect(() => {
    fetch("/data/batting.json")
      .then((res) => res.json())
      .then((data: Batter[]) => setBatters(data));
    fetch("/data/pitching.json")
      .then((res) => res.json())
      .then((data: Pitcher[]) => setPitchers(data));
    fetch("/data/fielding.json")
      .then((res) => res.json())
      .then((data: Fielder[]) => setFielders(data));
  }, []);

  const batterRows = batters.filter(
    (b) =>
      b.year === year && b.league === league && (!qualified || b.pa >= minPa),
  );
  const pitcherRows = pitchers.filter(
    (p) =>
      p.year === year && p.league === league && (!qualified || p.ip >= minIp), // ⑥
  );
  const fielderRows = fielders.filter(
    (f) =>
      f.year === year &&
      f.league === league &&
      f.position === position && // ⑤
      (!qualified || f.games >= minGames),
  );

  let qualifiedLabel = `規定打席以上（${minPa} 打席）`;
  let count = batterRows.length;
  if (kind === "pitching") {
    qualifiedLabel = `規定投球回以上（${minIp} 回）`;
    count = pitcherRows.length;
  } else if (kind === "fielding") {
    qualifiedLabel = `規定試合以上（${Math.ceil(minGames)} 試合）`;
    count = fielderRows.length; // ⑥
  }

  return (
    <main>
      <h1>プロ野球成績</h1>
      <PlayerSearch />
      <p>
        <Link to="/teams">チーム分析 →</Link>
      </p>

      <select value={kind} onChange={(e) => { setKind(e.target.value as Kind); setSelected([]); }}>
        <option value="batting">打撃</option>
        <option value="pitching">投球</option>
        <option value="fielding">守備</option>
      </select>

      <select value={year} onChange={(e) => { setYear(Number(e.target.value)); setSelected([]); }}>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}年
          </option>
        ))}
      </select>

      <select value={league} onChange={(e) => { setLeague(e.target.value); setSelected([]); }}>
        {" "}
        {/* ② */}
        {LEAGUES.map((l) => (
          <option key={l} value={l}>
            {l}
          </option>
        ))}
      </select>

      {kind === "fielding" && (
        <select value={position} onChange={(e) => setPosition(e.target.value)}>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      )}

      <label>
        <input
          type="checkbox"
          checked={qualified}
          onChange={(e) => setQualified(e.target.checked)} // ④
        />
        {qualifiedLabel}
      </label>

      <p>{count} 人</p>

      {canCompare && (
        <p>
          比較:{selected.length} / 3人を選択中{" "}
          {selected.length >= 2 && <Link to={compareUrl}>比較する</Link>}
        </p>
      )}

      {kind === "batting" && (
        <StatsTable
          key="batting"
          rows={batterRows}
          columns={BATTING_COLUMNS}
          rowKey={(b) => `${b.player_id}-${b.team_code}`}
          isSelected={(b) => selected.includes(b.player_id)}
          onToggle={canCompare ? (b) => toggle(b.player_id) : undefined}
          defaultSortKey="avg"
        />
      )}
      {kind === "pitching" && (
        <StatsTable
          key="pitching"
          rows={pitcherRows}
          columns={PITCHING_COLUMNS}
          rowKey={(p) => `${p.player_id}-${p.team_code}`}
          isSelected={(p) => selected.includes(p.player_id)}
          onToggle={canCompare ? (p) => toggle(p.player_id) : undefined}
          defaultSortKey="era"
        />
      )}
      {kind === "fielding" && (
        <StatsTable
          key={`fielding-${position}`}
          rows={fielderRows}
          columns={position === "捕手" ? CATCHER_COLUMNS : FIELDING_COLUMNS}
          rowKey={(f) => `${f.player_id}-${f.team_code}`}
          defaultSortKey="rf_g"
        />
      )}
    </main>
  );
}

export default RankingPage;
