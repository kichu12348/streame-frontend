import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home/Home";
import Player from "./pages/Player/Player";
import SeriesDetail from "./pages/SeriesDetail/SeriesDetail";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/movie/:id" element={<Player />} />
        <Route path="/series/:id" element={<SeriesDetail />} />
        <Route path="/episode/:id" element={<Player />} />
      </Routes>
    </BrowserRouter>
  );
}
