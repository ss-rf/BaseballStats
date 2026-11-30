import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Player } from "../types";

// 空白（全角も含む）を取り除く
function normalize(s: string): string {
  return s.replace(/\s/g, "");
}

function PlayerSearch() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [query, setQuery] = useState("");                           // 入力中の文字

  useEffect(() => {
    fetch("/data/players.json")                                        // ①
      .then((res) => res.json())
      .then((data: Player[]) => setPlayers(data));
  }, []);

  const q = normalize(query);
  const hits =
    q === ""
      ? []
      : players.filter((p) => normalize(p.name).includes(q)).slice(0, 20);   // ② ③

  return (
    <div>
      <input
        type="search"
        placeholder="選手名で検索"
        value={query}
        onChange={(e) => setQuery(e.target.value)}                                      // ④
      />
      {q !== "" && hits.length === 0 && <p>見つかりません</p>}
      <ul>
        {hits.map((p) => (
          <li key={p.player_id}>
            <Link to={`/players/${encodeURIComponent(p.player_id)}`}>{p.name}</Link>                         {/* ⑤ */}
            （{p.first_year}〜{p.last_year}年）                          {/* ⑥ */}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PlayerSearch;