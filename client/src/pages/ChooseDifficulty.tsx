import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDifficulties, type Difficulty } from "../api";

const LABELS: Record<string, string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
  AB: "Dễ",          // Alpha-Beta → Dễ
  GA: "Trung bình",  // Genetic Algorithm → Trung bình
  MCTS: "Khó"        // Monte Carlo Tree Search → Khó
};

// sắp xếp theo thứ tự Dễ → Trung bình → Khó
const WEIGHT: Record<string, number> = {
  EASY: 0, AB: 0,
  MEDIUM: 1, GA: 1,
  HARD: 2, MCTS: 2
};

export default function ChooseDifficulty() {
  const nav = useNavigate();
  const [diffs, setDiffs] = useState<Difficulty[]>([]);
  const [diff, setDiff] = useState<string>(""); // cho phép cả AB/GA/MCTS lẫn EASY/MEDIUM/HARD
  const [side, setSide] = useState<"BLACK" | "WHITE">("BLACK");

  useEffect(() => {
    getDifficulties().then(setDiffs).catch(() => alert("Không tải được độ khó"));
  }, []);

  const byCode = useMemo(() => Object.fromEntries(diffs.map(d => [d.code, d])), [diffs]);

  // Lấy danh sách mã độ khó từ backend (nếu có), nếu không thì fallback 3 mức chuẩn
  const optionCodes = useMemo(() => {
    const codes = diffs.length ? diffs.map(d => d.code) : ["EASY", "MEDIUM", "HARD"];
    return [...codes].sort((a, b) => (WEIGHT[a] ?? 99) - (WEIGHT[b] ?? 99));
  }, [diffs]);

  const start = () => {
    if (!diff) { alert("Chọn độ khó trước"); return; }
    nav(`/game?diff=${encodeURIComponent(diff)}&side=${side}`);
  };

  return (
    <div className="fullscreen">
      <div className="card centered">
        <h1 className="text-center">Chọn độ khó</h1>

        {/* Độ khó hiển thị bằng tiếng Việt */}
        <div className="segmented section">
          {optionCodes.map(code => (
            <div key={code}>
              <input
                id={`diff-${code}`}
                type="radio"
                name="difficulty"
                checked={diff === code}
                onChange={() => setDiff(code)}
              />
              <label htmlFor={`diff-${code}`}>
                {LABELS[code] ?? "Độ khó"}
              </label>
            </div>
          ))}
        </div>

        <div className="section">
          <h3 className="text-center">Chọn màu quân</h3>
          <div className="radio-pill">
            <div>
              <input id="side-b" type="radio" name="side"
                     checked={side === "BLACK"} onChange={() => setSide("BLACK")} />
              <label htmlFor="side-b">Đen đi trước</label>
            </div>
            <div>
              <input id="side-w" type="radio" name="side"
                     checked={side === "WHITE"} onChange={() => setSide("WHITE")} />
              <label htmlFor="side-w">Trắng đi sau</label>
            </div>
          </div>
        </div>

        <div className="actions equal section" style={{justifyContent:"center"}}>
          <button className="btn" onClick={start}>Bắt đầu</button>
        </div>

        <div className="section">
          <h4 className="text-center">Gợi ý</h4>
          <h5 className="text-center">Trắng sẽ đi sau; nếu chọn Trắng, AI sẽ đi nước đầu tiên.</h5>
        </div>
      </div>
    </div>
  );
}
