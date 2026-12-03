import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
} from "recharts";
import type { Column, RadarRow } from "../types"; // Column を足す
import StatsTable from "../StatsTable"; // 追加

// レーダーの軸（key は radar_*.json の列名）
// レーダーの軸（key は radar_*.json の指標の列名）
const BATTING_AXES: Column<RadarRow>[] = [
  { key: "avg", label: "打率", digits: 3 },
  { key: "iso", label: "長打力（ISO）", digits: 3 },
  { key: "bb_pct", label: "選球眼（BB%）", digits: 1, percent: true },
  {
    key: "k_pct",
    label: "三振の少なさ（K%）",
    digits: 1,
    percent: true,
    lowerIsBetter: true,
  },
  { key: "sb", label: "盗塁数" },
  { key: "woba", label: "総合（wOBA）", digits: 3 }, // ①
];

const PITCHING_AXES: Column<RadarRow>[] = [
  { key: "era", label: "防御率", digits: 2, lowerIsBetter: true },
  { key: "fip", label: "FIP", digits: 2, lowerIsBetter: true },
  { key: "whip", label: "WHIP", digits: 2, lowerIsBetter: true },
  { key: "k9", label: "奪三振（K/9）", digits: 2 },
  { key: "bb9", label: "制球（BB/9）", digits: 2, lowerIsBetter: true },
  { key: "ip", label: "投球回", digits: 1 },
];

const COLORS = ["#1d4ed8", "#dc2626", "#16a34a"]; // 青・赤・緑

// 実際の成績の書き方（.306 / 26.7% / 39）
function formatStat(value: number, c: Column<RadarRow>): string {
  if (c.percent) return (value * 100).toFixed(c.digits ?? 1) + "%";
  if (c.digits !== undefined) return value.toFixed(c.digits);
  return String(value);
}

function ComparePage() {
  const [params] = useSearchParams();
  const kind = params.get("kind") ?? "batting";
  const year = Number(params.get("year")); // ②
  const ids = (params.get("ids") ?? "").split(","); // ③

  const [rows, setRows] = useState<RadarRow[]>([]);

  useEffect(() => {
    fetch(`/data/radar_${kind}.json`)
      .then((res) => res.json())
      .then((data: RadarRow[]) => setRows(data));
  }, [kind]); // ④

  const players = rows.filter(
    (r) => r.year === year && ids.includes(r.player_id),
  ); // ⑤
  const axes = kind === "pitching" ? PITCHING_AXES : BATTING_AXES;

  // Recharts 用に「軸ごと」の形に並べ替える
  // 形は順位（_pctl）で描き、マウスを乗せたときは実際の成績と順位を出す
  const data = axes.map((a) => {
    const key = String(a.key);
    const point: Record<string, string | number> = { label: a.label };
    players.forEach((p, i) => {
      point[`p${i}`] = p[`${key}_pctl`]; // ②
      point[`p${i}_text`] =
        `${formatStat(Number(p[key]), a)}（${p.n} 人中 ${p[`${key}_rank`]} 位）`; // ③
    });
    return point;
  });

  const tableColumns: Column<RadarRow>[] = [
    { key: "name", label: "選手" },
    { key: "team", label: "球団" },
    ...axes, // ⑤
  ];

  return (
    <main>
      <p>
        <Link to="/">← ランキングに戻る</Link>
      </p>
      <h1>
        選手比較（{year}年・{kind === "pitching" ? "投球" : "打撃"}）
      </h1>
      <p>
        外側ほど良い（同じ年度・リーグの規定到達者の中での位置。100 が最高）
      </p>

      <RadarChart width={600} height={450} data={data}>
        <PolarGrid />
        <PolarAngleAxis dataKey="label" />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />{" "}
        {/* ④ */}
        {players.map((p, i) => (
          <Radar
            key={p.player_id}
            dataKey={`p${i}`}
            name={p.name}
            stroke={COLORS[i]}
            fill={COLORS[i]}
            fillOpacity={0.2}
          />
        ))}
        <Legend />
        <Tooltip formatter={(_value, _name, item) => item.payload[`${item.dataKey}_text`]} />
      </RadarChart>
      <h2>実際の成績</h2>
      <StatsTable
        rows={players}
        columns={tableColumns}
        rowKey={(p) => p.player_id}
        defaultSortKey="name"
      />
    </main>
  );
}

export default ComparePage;
