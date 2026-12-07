import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { PlayerType, Similar } from "./types";

type Props = {
  playerId: string;
  kind: "batting" | "pitching"; // どちらの JSON を読むか
};

function SimilarPlayers({ playerId, kind }: Props) {
  const [similar, setSimilar] = useState<Similar[]>([]);
  const [types, setTypes] = useState<PlayerType[]>([]);

  useEffect(() => {
    fetch(`/data/similar_${kind}.json`)
      .then((res) => res.json())
      .then((data: Similar[]) => setSimilar(data));
    fetch(`/data/types_${kind}.json`)                                       // ②
      .then((res) => res.json())
      .then((data: PlayerType[]) => setTypes(data));
  }, [kind]);

  const myTypes = types
    .filter((t) => t.player_id === playerId)                                    // ③
    .sort((a, b) => b.year - a.year); // 新しい年度から

  if (myTypes.length === 0) return null; // 対象の年度がなければ何も出さない

  return (
    <>
      <h3>タイプと似ている選手</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>年度</th>
              <th>タイプ</th>
              <th>似ている選手（近い順）</th>
            </tr>
          </thead>
          <tbody>
            {myTypes.map((t) => (
              <tr key={`${t.year}-${t.type}`}>
                <td>{t.year}</td>
                <td>{t.role ? `${t.role}・${t.type}` : t.type}</td>
                <td>
                  {similar
                    .filter((s) => s.player_id === playerId && s.year === t.year) // ④
                    .map((s, i) => (
                      <span key={s.rank}>
                        {i > 0 && " / "}
                        <Link to={`/players/${s.sim_player_id}`}>                    {/* ⑤ */}
                          {s.sim_name}（{s.sim_year}）
                        </Link>
                      </span>
                    ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default SimilarPlayers;