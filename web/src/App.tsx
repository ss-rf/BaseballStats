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
    </BrowserRouter>
  );
}

export default App;