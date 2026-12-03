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
  ScatterChart,
  Scatter,
  ReferenceLine,
} from "recharts";
import type { Column, Team, TeamRank } from "../types";
import StatsTable from "../StatsTable";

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

const YEARS = Array.from(
  { length: LATEST_YEAR - 2005 + 1 },
  (_, i) => LATEST_YEAR - i,
);

const TEAM_COLUMNS: Column<Team>[] = [
  { key: "rank", label: "順位", lowerIsBetter: true },
  { key: "team", label: "球団" },
  { key: "wins", label: "勝" },
  { key: "losses", label: "敗", lowerIsBetter: true },
  { key: "draws", label: "分" },
  { key: "win_pct", label: "勝率", digits: 3 },
  { key: "runs", label: "得点" },
  { key: "runs_allowed", label: "失点", lowerIsBetter: true }, // ①
  { key: "run_diff", label: "得失点差" },
  { key: "pyth_pct", label: "ピタゴラス勝率", digits: 3 },
  { key: "pyth_wins", label: "見込み勝利数", digits: 1 },
  { key: "luck", label: "見込みとの差", digits: 1 },
];

function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [ranks, setRanks] = useState<TeamRank[]>([]);
  const [league, setLeague] = useState(LEAGUES[0]);
  const [focus, setFocus] = useState(""); // 目立たせる球団（"" ならすべて）
  const [year, setYear] = useState(LATEST_YEAR);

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

   // 散布図と表に出す球団 = 選んだ年度に、選んだリーグにいる 6 球団
   const yearTeams = teams.filter((t) => t.year === year && t.league === league);   // ②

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
      <h2>得失点と勝率</h2>
      <p>
        横軸は得点と失点から計算した「見込みの勝率」（ピタゴラス勝率）、縦軸は実際の勝率です。
        点線より上のチームは、見込みより多く勝っています。灰色の点は 2005〜
        {LATEST_YEAR} 年の全チームです。
      </p>
      <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
        {YEARS.map((y) => (
          <option key={y} value={y}>
            {y}年
          </option>
        ))}
      </select>

      <ScatterChart
        width={800}
        height={420}
        margin={{ top: 10, right: 20, bottom: 10 }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          type="number"
          dataKey="pyth_pct"
          name="ピタゴラス勝率"
          domain={[0.25, 0.75]}
          ticks={[0.3, 0.4, 0.5, 0.6, 0.7]}
        />
        <YAxis
          type="number"
          dataKey="win_pct"
          name="勝率" // ③
          domain={[0.25, 0.75]}
          ticks={[0.3, 0.4, 0.5, 0.6, 0.7]}
        />
        {/* 「見込みどおり」の斜めの線（左下から右上へ） */}
        <ReferenceLine
          segment={[
            { x: 0.25, y: 0.25 },
            { x: 0.75, y: 0.75 },
          ]}
          stroke="#9ca3af"
          strokeDasharray="4 4"
        />
        {/* 背景: 全年度のチーム（凡例には出さない） */}
        <Scatter
          name="全年度"
          data={teams}
          fill="#e5e7eb"
          legendType="none"
        />{" "}
        {/* ④ */}
        {/* 選んだ年度の 6 球団を、1 球団ずつ球団カラーで */}
        {yearTeams.map((t) => (
          <Scatter
            key={t.franchise}
            name={t.team}
            data={[t]}
            fill={TEAM_COLORS[t.franchise]}
            stroke="#374151"
          />
        ))}
        <Tooltip
          content={({ payload }) => {
            const t = payload?.[0]?.payload as Team | undefined;
            if (!t) return null;
            return (
              <div
                style={{
                  background: "#fff",
                  border: "1px solid #d1d5db",
                  padding: 8,
                }}
              >
                {t.year}年 {t.team}
                <br />
                勝率 {t.win_pct.toFixed(3)} / ピタゴラス {t.pyth_pct.toFixed(3)}
              </div>
            );
          }}
        />
        <Legend />
      </ScatterChart>

      <StatsTable
        key={`${year}-${league}`}
        rows={yearTeams}
        columns={TEAM_COLUMNS}
        rowKey={(t) => t.team_code}
        defaultSortKey="rank" // ⑤
      />
    </main>
  );
}

export default TeamsPage;
