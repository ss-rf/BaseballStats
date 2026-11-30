import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import type { Column, Row } from "./types";

type Props<T extends Row> = {
  rows: T[];
  columns: Column<T>[];            // グラフにできる列（プルダウンの選択肢）
};

function TrendChart<T extends Row>({ rows, columns }: Props<T>) {
  const [metric, setMetric] = useState(columns[0]);             // ① 最初は先頭の列

  // 年度の古い順に並べる
  const data = [...rows].sort((a, b) => Number(a.year) - Number(b.year));

  return (
    <div>
      <select
        value={String(metric.key)}
        onChange={(e) => {
          const c = columns.find((c) => String(c.key) === e.target.value);
          if (c) setMetric(c);
        }}
      >
        {columns.map((c) => (
          <option key={String(c.key)} value={String(c.key)}>
            {c.label}                                                {/* ② */}
          </option>
        ))}
      </select>

      <LineChart width={700} height={300} data={data}>             {/* ③ */}
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} allowDecimals={false} />                                    {/* ④ */}
        <YAxis />
        <Tooltip />
        <Line dataKey={String(metric.key)} name={metric.label} />
      </LineChart>
    </div>
  );
}

export default TrendChart;