import { Link, useParams } from "react-router";

function PlayerPage() {
  const { playerId } = useParams();                       // ① URL パラメータを取り出す

  return (
    <main>
      <p><Link to="/">← ランキングに戻る</Link></p>
      <h1>{playerId}</h1>
    </main>
  );
}

export default PlayerPage;