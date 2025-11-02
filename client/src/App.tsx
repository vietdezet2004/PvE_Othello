import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import ChooseDifficulty from "./pages/ChooseDifficulty";
import Game from "./pages/Game";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home/>} />
        <Route path="/choose" element={<ChooseDifficulty/>} />
        {/* vào lại trận cũ */}
        <Route path="/game/:matchId" element={<Game/>} />
        {/* tạo trận mới từ diff & side */}
        <Route path="/game" element={<Game/>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
