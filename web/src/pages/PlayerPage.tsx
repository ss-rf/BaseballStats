import { useState, useEffect } from "react"; // ① 2 つ
import { Link, useParams } from "react-router";
import type { Batter, Pitcher, Fielder, Column } from "../types";
import StatsTable from "../StatsTable";
import TrendChart from "../TrendChart";
import SimilarPlayers from "../SimilarPlayers";

const BATTING_COLUMNS: Column<Batter>[] = [
  { key: "year", label: "年度" }, // ②
  { key: "team", label: "球団" },
  { key: "games", label: "試合" },
  { key: "pa", label: "打席" },
  { key: "hits", label: "安打" },
  { key: "hr", label: "本塁打" },
  { key: "rbi", label: "打点" },
  { key: "sb", label: "盗塁" },
  { key: "avg", label: "打率", digits: 3 },
  { key: "obp", label: "出塁率", digits: 3 },
  { key: "slg", label: "長打率", digits: 3 },
  { key: "iso", label: "ISO", digits: 3 },
  { key: "babip", label: "BABIP", digits: 3 },
  { key: "k_pct", label: "K%", digits: 1, percent: true, lowerIsBetter: true },
  { key: "bb_pct", label: "BB%", digits: 1, percent: true },
];

const PITCHING_COLUMNS: Column<Pitcher>[] = [
  { key: "year", label: "年度" },
  { key: "team", label: "球団" },
  { key: "games", label: "登板" },
  { key: "wins", label: "勝" },
  { key: "losses", label: "敗", lowerIsBetter: true },
  { key: "saves", label: "S" },
  { key: "holds", label: "H" },
  { key: "ip", label: "投球回", digits: 1 },
  { key: "so", label: "奪三振" },
  { key: "era", label: "防御率", digits: 2, lowerIsBetter: true },
  { key: "whip", label: "WHIP", digits: 2, lowerIsBetter: true },
  { key: "k9", label: "K/9", digits: 2 },
  { key: "bb9", label: "BB/9", digits: 2, lowerIsBetter: true },
  { key: "fip", label: "FIP", digits: 2, lowerIsBetter: true },
];

const FIELDING_COLUMNS: Column<Fielder>[] = [
  { key: "year", label: "年度" },
  { key: "team", label: "球団" },
  { key: "position", label: "守備位置" },
  { key: "games", label: "試合" },
  { key: "po", label: "刺殺" },
  { key: "a", label: "補殺" },
  { key: "e", label: "失策", lowerIsBetter: true },
  { key: "fpct", label: "守備率", digits: 3 },
  { key: "rf_g", label: "RF/G", digits: 2 },
];

function PlayerPage() {
  const { playerId } = useParams();

  const [batters, setBatters] = useState<Batter[]>([]);
  const [pitchers, setPitchers] = useState<Pitcher[]>([]);
  const [fielders, setFielders] = useState<Fielder[]>([]);

  useEffect(() => {
    // ③ RankingPage の fetch 3 つと同じものを書く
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

  const batterRows = batters.filter((b) => b.player_id === playerId); // ④
  const pitcherRows = pitchers.filter((p) => p.player_id === playerId);
  const fielderRows = fielders.filter((f) => f.player_id === playerId);

  const name =
    batterRows[0]?.name ?? pitcherRows[0]?.name ?? fielderRows[0]?.name; // ⑤

  return (
    <main>
      <p>
        <Link to="/">← ランキングに戻る</Link>
      </p>
      <h1>{name ?? "読み込み中…"}</h1>

      {batterRows.length > 0 && (
        <>
          <h2>打撃</h2>
          <StatsTable
            rows={batterRows}
            columns={BATTING_COLUMNS}
            rowKey={(b) => `${b.year}-${b.team_code}`}
            defaultSortKey="year"
          />
          <TrendChart
            rows={batterRows.filter((b) => b.pa >= 50)}
            columns={BATTING_COLUMNS.slice(2)}
          />
          <SimilarPlayers playerId={playerId ?? ""} kind="batting" />
        </>
      )}
      {pitcherRows.length > 0 && (
        <>
          <h2>投球</h2>
          <StatsTable
            rows={pitcherRows}
            columns={PITCHING_COLUMNS}
            rowKey={(p) => `${p.year}-${p.team_code}`}
            defaultSortKey="year"
          />
          <TrendChart
            rows={pitcherRows.filter((p) => p.ip >= 20)}
            columns={PITCHING_COLUMNS.slice(2)}
          />
          <SimilarPlayers playerId={playerId ?? ""} kind="pitching" />
          {/* ⑤ */}
        </>
      )}
      {fielderRows.length > 0 && (
        <>
          <h2>守備</h2>
          <StatsTable
            rows={fielderRows}
            columns={FIELDING_COLUMNS}
            rowKey={(f) => `${f.year}-${f.team_code}-${f.position}`} // ⑥
            defaultSortKey="year"
          />
        </>
      )}
    </main>
  );
}

export default PlayerPage;
