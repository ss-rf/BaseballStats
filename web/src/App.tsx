import { BrowserRouter, Route, Routes } from "react-router";
import RankingPage from "./pages/RankingPage";
import PlayerPage from "./pages/PlayerPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RankingPage />} />
        <Route path="/players/:playerId" element={<PlayerPage />} />   {/* ② */}
      </Routes>
      <footer>                                                         {/* ① */}
        <p>
          データ出典:{" "}
          <a href="https://npb.jp/" target="_blank" rel="noopener noreferrer">   {/* ② */}
            NPB（日本野球機構）
          </a>
        </p>
      </footer>                                                        {/* ① */}
    </BrowserRouter>
  );
}

export default App;