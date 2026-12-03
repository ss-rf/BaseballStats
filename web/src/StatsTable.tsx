import { useState } from "react";
import type { Column, Row } from "./types";
import { Link } from "react-router";

type Props<T extends Row> = {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string; // 行ごとの key を作る関数
  defaultSortKey: keyof T;
  isSelected?: (row: T) => boolean; // 比較用に選ばれているか
  onToggle?: (row: T) => void;      // チェックボックスを押したとき
};

function StatsTable<T extends Row>({
  rows,
  columns,
  rowKey,
  defaultSortKey,
  isSelected,
  onToggle,
}: Props<T>) {
  const [sortKey, setSortKey] = useState<keyof T>(defaultSortKey); // ②

  const first = columns.find((c) => c.key === defaultSortKey); // 最初に並べる列の定義
  const [desc, setDesc] = useState(!first?.lowerIsBetter); // ②

  function formatValue(
    value: unknown,
    digits?: number,
    percent?: boolean,
  ): string {
    if (value === null) return "-";
    if (typeof value === "number" && percent)
      return (value * 100).toFixed(digits ?? 1) + "%"; // ② ③
    if (typeof value === "number" && digits !== undefined)
      return value.toFixed(digits);
    return String(value);
  }

  function handleSort(c: Column<T>) {
    if (c.key === sortKey) {
      setDesc(!desc);
    } else {
      setSortKey(c.key);
      setDesc(!c.lowerIsBetter); // ③
    }
  }

  const sorted = [...rows].sort((a, b) => {
    // ③
    const x = a[sortKey];
    const y = b[sortKey];
    if (x === y) return 0;
    if (x === null) return 1; // null は常に下
    if (y === null) return -1;
    if (x < y) return desc ? 1 : -1;
    return desc ? -1 : 1;
  });

  function mark(key: keyof T) {
    if (key !== sortKey) return "";
    return desc ? "▼" : "▲";
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {onToggle && <th>比較</th>}
            {columns.map((c) => (
              <th key={String(c.key)} onClick={() => handleSort(c)}>
                {c.label}
                {mark(c.key)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={rowKey(row)}>
              {onToggle && (
                <td>
                  <input
                    type="checkbox"
                    checked={isSelected?.(row) ?? false}
                    onChange={() => onToggle(row)}
                  />
                </td>
              )}
              {columns.map((c) => (
                <td
                  key={String(c.key)}
                  className={typeof row[c.key] === "string" ? undefined : "num"}
                >
                  {c.link ? (
                    <Link to={c.link(row)}>
                      {formatValue(row[c.key], c.digits, c.percent)}
                    </Link>
                  ) : (
                    formatValue(row[c.key], c.digits, c.percent)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StatsTable;
