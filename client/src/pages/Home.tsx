import React from "react";
import { useNavigate } from "react-router-dom";

export default function Home(){
  const nav = useNavigate();
  return (
    <div className="fullscreen">
      <div className="card centered center">
        <h1>Othello</h1>
        <p>Chào mừng! Bấm “Chơi với máy” để chọn độ khó và bắt đầu.</p>
        <div className="actions equal">
          <button className="btn" onClick={()=>nav("/choose")}>
            Chơi với máy
          </button>
        </div>
      </div>
    </div>
  );
}
