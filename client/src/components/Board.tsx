import React from "react";
import type { State } from "../api";

type Props = {
  state: State | null;
  onPlay?: (pos:number)=>void;
  disabled?: boolean;
  hints?: number[];
  lastHuman?: number|null;
  lastAI?: number|null;
};

export default function Board({
  state, onPlay, disabled, hints, lastHuman, lastAI
}: Props){
  const hintSet = new Set(hints || []);

  return (
    <div className="board-frame">
      {/* Bảng 8x8 */}
      <div className="board-8x8">
        {Array.from({ length: 64 }).map((_, i) => {
          const v = state?.map?.[i] ?? 0;
          const canPlay = state && hintSet.has(i);
          const lastH = lastHuman === i;
          const lastA = lastAI === i;

          return (
            <div
              key={i}
              className={`cell ${(i%2) ? "lt" : "dk"} ${canPlay?"hint":""} ${disabled?"disabled":""}`}
              onClick={()=> (onPlay && canPlay && !disabled) ? onPlay(i) : undefined}
            >
              {v!==0 && <div className={`disc ${v===1?'black':'white'}`} />}
              {canPlay && <span className="dot" />}
              {(lastH || lastA) && <span className={`last ${lastH?'human':'ai'}`} />}
            </div>
          );
        })}
      </div>

      {/* “Khay” bên phải (màu nâu đỏ) */}
      <div className="board-tray" />
    </div>
  );
}
