import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Board from "../components/Board";
import { createMatch, getMatch, getLegal, playMoveTwoStep, aiMove, type State } from "../api";

export default function Game(){
  const nav = useNavigate();
  const { matchId: matchIdParam } = useParams();
  const [sp] = useSearchParams();

  const [matchId, setMatchId] = useState<string | null>(matchIdParam || null);
  const [state, setState] = useState<State | null>(null);
  const [hints, setHints] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [lastHuman, setLastHuman] = useState<number|null>(null);
  const [lastAI, setLastAI] = useState<number|null>(null);
  const [result, setResult] = useState<{winner?: string, blackCount?: number, whiteCount?: number} | null>(null);

  // 1) Nếu không có matchId -> tạo mới từ query diff/side
  useEffect(()=> {
    (async () => {
      if (matchId) return;
      const diff = sp.get("diff") as "EASY"|"MEDIUM"|"HARD" | null;
      const side = sp.get("side") as "BLACK"|"WHITE" | null;
      if (!diff || !side){ nav("/choose", { replace: true }); return; }
      try{
        const { matchId: id, state: s } = await createMatch({ difficulty: diff, userColor: side });
        setMatchId(id);
        setState(s);
      }catch(e:any){ alert(e.message || "Không tạo được trận"); nav("/choose", { replace:true }); }
    })();
  }, [matchId, sp, nav]);

  // 2) Khi đã có matchId -> load state + legal
  useEffect(()=> {
    if (!matchId) return;
    (async ()=>{
      const m = await getMatch(matchId);
      setState(m.state);
      try{ const { legal } = await getLegal(matchId); setHints(legal); } catch {}
    })();
  }, [matchId]);

  const info = useMemo(()=>{
    if (!state) return "";
    return `Lượt: ${state.side==='BLACK'?'Đen':'Trắng'} • Đen: ${state.black ?? ''} • Trắng: ${state.white ?? ''}`;
  }, [state]);

  const onPlay = async (pos:number) => {
    if (!matchId || !state) return;
    setBusy(true);
    setThinking(false);

    try {
      // B1: người chơi đi (two-step)
      const r = await playMoveTwoStep(matchId, pos);
      setLastHuman(pos);
      setLastAI(null);
      setState(r.afterPlayer);
      const lg = await getLegal(matchId); setHints(lg.legal);

      if (r.finished){
        setResult({ winner: r.winner, blackCount: r.blackCount, whiteCount: r.whiteCount });
        setBusy(false);
        return;
      }

      // B2: delay 1s rồi AI đi
      setThinking(true);
      await new Promise(res => setTimeout(res, 1000));

      const a = await aiMove(matchId);
      setThinking(false);
      setLastAI(a.aiMove ?? null);
      setState(a.newState);
      const lg2 = await getLegal(matchId); setHints(lg2.legal);

      if (a.finished){
        setResult({ winner: a.winner, blackCount: a.blackCount, whiteCount: a.whiteCount });
      }
    } catch(e:any){
      alert(e.message || "Lỗi");
    } finally {
      setBusy(false);
    }
  };

  // ======= Helper hiển thị kết quả =======
  const winnerLabel = useMemo(()=>{
    if (!result?.winner) return "";
    if (result.winner === "USER") return "🎉 Bạn thắng!";
    if (result.winner === "AI")   return "😵 Bạn thua!";
    return "🤝 Hoà!";
  }, [result]);

  const winnerClass = useMemo(()=>{
    if (!result?.winner) return "";
    if (result.winner === "USER") return "win";
    if (result.winner === "AI")   return "lose";
    return "draw";
  }, [result]);

  return (!matchId || !state)
  ? <div className="fullscreen"><div className="card centered">Đang khởi tạo ván…</div></div>
  : (
    <div className="fullscreen">
      <div className="card centered">

        {/* Thanh trên cùng giống ảnh */}
        <div className="game-top">
          <button className="btn pill secondary sm" onClick={()=>nav("/")}>← Về Home</button>
          <div className="title">Game Othello</div>
          <div />
        </div>

        <div className="game-wrap">
          {/* Bên trái: khung gỗ + Pass */}
          <div className="game-left">
            <Board
              state={state}
              hints={hints}
              disabled={busy || !!result}
              onPlay={onPlay}
              lastHuman={lastHuman}
              lastAI={lastAI}
            />

            <div className="pass-row">
              <button className="pill muted" disabled={!!result}>Pass</button>
            </div>
          </div>

          {/* Bên phải: điểm + nút */}
          <aside className="game-right">
            <div className="score-card">
              <span className="score-disc black" />
              <span className="score-num">{state.black ?? 0}</span>
            </div>
            <div className="score-card">
              <span className="score-disc white" />
              <span className="score-num">{state.white ?? 0}</span>
            </div>

            <button className="btn orange big" onClick={()=>window.location.reload()}>Start lại</button>
            <button className="btn ghost big" onClick={()=>alert("Undo đang phát triển")}>Undo</button>
          </aside>
        </div>

        {/* ======= Modal kết thúc ván ======= */}
        {result && (
          <div className="modal-overlay">
            <div className="modal">
              <h2 className={`modal-title ${winnerClass}`}>{winnerLabel}</h2>
              <p className="modal-sub">
                Tỉ số: <b>Đen {result.blackCount ?? state.black}</b> • <b>Trắng {result.whiteCount ?? state.white}</b>
              </p>
              <div className="actions equal">
                <button className="btn primary" onClick={()=>window.location.reload()}>Chơi lại</button>
                <button className="btn secondary" onClick={()=>nav("/")}>Về Home</button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
