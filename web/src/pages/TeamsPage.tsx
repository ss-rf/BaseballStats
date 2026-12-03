import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { Team, TeamRank } from "../types";

const LEAGUES = ["セントラル・リーグ", "パシフィック・リーグ"];
const LATEST_YEAR = 2026;

// 球団ごとの線の色（応援ボードの背景色）
const TEAM_COLORS: Record<string, string> = {
  // セ・リーグ
  t: "#FFE100", // 阪神
  g: "#F97709", // 巨人
  d: "#002569", // 中日
  c: "#E50012", // 広島
  db: "#0055A5", // DeNA
  s: "#98C145", // ヤクルト
  // パ・リーグ
  h: "#F5C700", // ソフトバンク
  f: "#01609A", // 日本ハム
  m: "#1A1A1A", // ロッテ
  l: "#102961", // 西武
  b: "#000019", // オリックス
  e: "#860010", // 楽天
};
function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [ranks, setRanks] = useState<TeamRank[]>([]);
  const [league, setLeague] = useState(LEAGUES[0]);
  const [focus, setFocus] = useState(""); // 目立たせる球団（"" ならすべて）

  useEffect(() => {
    fetch("/data/teams.json")
      .then((res) => res.json())
      .then((data: Team[]) => setTeams(data));
    fetch("/data/team_ranks.json") // ①
      .then((res) => res.json())
      .then((data: TeamRank[]) => setRanks(data));
  }, []);

  // 線を引く球団 = 最新年度に、選んだリーグにいる 6 球団
  const latest = teams.filter(
    (t) => t.year === LATEST_YEAR && t.league === league,
  ); // ②

  return (
    <main>
      <p>
        <Link to="/">← ランキングに戻る</Link>
      </p>
      <h1>チーム分析</h1>

      <select
        value={league}
        onChange={(e) => {
          setLeague(e.target.value);
          setFocus("");
        }}
      >
        {LEAGUES.map((l) => (
          <option key={l} value={l}>
            {l}
          </option>
        ))}
      </select>

      <h2>順位の推移</h2>
      <select value={focus} onChange={(e) => setFocus(e.target.value)}>
        <option value="">すべての球団</option>
        {latest.map((t) => (
          <option key={t.franchise} value={t.franchise}>
            {t.team}
          </option>
        ))}
      </select>

      <LineChart
        width={800}
        height={360}
        data={ranks}
        margin={{ top: 10, right: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="year"
          type="number"
          domain={["dataMin", "dataMax"]}
          allowDecimals={false}
        />
        <YAxis
          reversed
          domain={[1, 6]}
          ticks={[1, 2, 3, 4, 5, 6]}
          interval={0}
        />{" "}
        {/* ③ */}
        <Tooltip itemSorter={(item) => Number(item.value)} />
        <Legend />
        {latest.map((t) => (
          <Line
            key={t.franchise}
            dataKey={t.franchise} // ④
            name={t.team}
            stroke={
              focus === "" || focus === t.franchise
                ? TEAM_COLORS[t.franchise]
                : "#d1d5db"
            }
            strokeWidth={focus === t.franchise ? 3 : 1.5}
          />
        ))}
      </LineChart>
    </main>
  );
}

export default TeamsPage;
