import { useEffect, useState } from "react";
import type { Batter } from "./types";

// 2026, 2025, ..., 2005 の配列を作る
const YEARS = Array.from({ length: 2026 - 2005 + 1 }, (_, i) => 2026 - i);
const LEAGUES = ["セントラル・リーグ", "パシフィック・リーグ"];

function App() {
  const [batters, setBatters] = useState<Batter[]>([]);
  const [year, setYear] = useState(2026);
  const [league, setLeague] = useState(LEAGUES[0]);

  const [sortKey, setSortKey] = useState<keyof Batter>("avg");    // ① Batter の列名のどれか
  const [desc, setDesc] = useState(true);                         // true なら大きい順

  useEffect(() => {
    fetch("/data/batting.json")
      .then((res) => res.json())
      .then((data: Batter[]) => setBatters(data));
  }, []);

  const rows = batters.filter((b) => b.year === year && b.league === league);   // ①

  function handleSort(key: keyof Batter) {
    if (key === sortKey) {
      setDesc(!desc);                                              // ② 今と逆にする
    } else {
      setSortKey(key);
      setDesc(true);
    }
  }

  const sorted = [...rows].sort((a, b) => {                       // ③
    const x = a[sortKey];
    const y = b[sortKey];
    if (x === y) return 0;
    if (x === null) return 1;      // null は常に下
    if (y === null) return -1;
    if (x < y) return desc ? 1 : -1;
    return desc ? -1 : 1;
  });

  function mark(key: keyof Batter) {
    if (key !== sortKey) return "";
    return desc ? "▼" : "▲";
  }

  return (
    <main>
      <h1>プロ野球成績</h1>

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

      <p>{rows.length} 人</p>

      <table>
        <thead>
          <tr>
            <th onClick={() => handleSort("name")}>選手{mark("name")}</th>
            <th onClick={() => handleSort("team")}>球団{mark("team")}</th>
            <th onClick={() => handleSort("games")}>試合{mark("games")}</th>
            <th onClick={() => handleSort("pa")}>打席{mark("pa")}</th>
            <th onClick={() => handleSort("avg")}>打率{mark("avg")}</th>
            <th onClick={() => handleSort("hr")}>本塁打{mark("hr")}</th>
            <th onClick={() => handleSort("rbi")}>打点{mark("rbi")}</th>
            <th onClick={() => handleSort("babip")}>BABIP{mark("babip")}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((b) => (
            <tr key={`${b.player_id}-${b.team_code}`}>
              <td>{b.name}</td>
              <td>{b.team}</td>
              <td>{b.games}</td>
              <td>{b.pa}</td>
              <td>{b.avg.toFixed(3)}</td>
              <td>{b.hr}</td>
              <td>{b.rbi}</td>
              <td>{b.babip === null ? "-" : b.babip.toFixed(3)}</td>             {/* ③ */}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

export default App;