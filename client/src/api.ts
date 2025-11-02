export type Difficulty = {
  code: "EASY" | "MEDIUM" | "HARD";
  name: string;
  algorithm: "ALPHABETA" | "MCTS" | "GA";
  calculate_time_ms?: number;
  outcome_depth?: number;
  time_ms?: number;
  max_rollout?: number;
  explore_c?: number;
};

export type State = {
  map: number[]; // 64: 0 empty, 1 black, -1 white
  side: "BLACK" | "WHITE";
  userColor?: "BLACK" | "WHITE";
  black?: number; white?: number; space?: number;
};

async function j(r: Response){ try{ return await r.json(); }catch{ return {}; } }

export async function getDifficulties(): Promise<Difficulty[]> {
  const r = await fetch(`/api/pve/difficulties`);
  if (!r.ok) throw new Error("Không lấy được độ khó");
  return r.json();
}

type CreateMatchArg =
  | { difficulty: "EASY"|"MEDIUM"|"HARD"; userColor: "BLACK"|"WHITE" }
  | [diff: "EASY"|"MEDIUM"|"HARD", side: "BLACK"|"WHITE"]; // tương thích ngược

export async function createMatch(arg: CreateMatchArg){
  const body = Array.isArray(arg)
    ? { diffCode: arg[0], userColor: arg[1] }
    : { diffCode: arg.difficulty, userColor: arg.userColor };

  const r = await fetch(`/api/pve/matches`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await j(r);
  if (!r.ok) throw new Error((data as any).error || "Không tạo được trận");
  return data as { matchId: string; state: State; aiMove?: number };
}

export async function getMatch(matchId: string){
  const r = await fetch(`/api/pve/matches/${matchId}`);
  const data = await j(r);
  if (!r.ok) throw new Error((data as any).error || "Không lấy được trận");
  return data as { id: string; state: State; userColor: "BLACK"|"WHITE"; diffCode: string };
}

export async function getLegal(matchId: string){
  const r = await fetch(`/api/pve/matches/${matchId}/legal`);
  const data = await j(r);
  if (!r.ok) throw new Error((data as any).error || "Không lấy được legal moves");
  return data as { side: "BLACK"|"WHITE"; legal: number[] };
}

/** Two-step: gửi nước người chơi, chưa gọi AI */
export async function playMoveTwoStep(matchId: string, pos: number){
  const r = await fetch(`/api/pve/matches/${matchId}/player-move`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pos, twoStep: true })
  });
  const data = await j(r);
  if (!r.ok) throw new Error((data as any).error || "Nước đi không hợp lệ");
  return data as { afterPlayer: State; finished?: boolean; winner?: string; blackCount?: number; whiteCount?: number };
}

/** Gọi AI đi (dùng sau khi delay 1s) */
export async function aiMove(matchId: string){
  const r = await fetch(`/api/pve/matches/${matchId}/ai-move`, { method: "POST" });
  const data = await j(r);
  if (!r.ok) throw new Error((data as any).error || "AI Engine 500");
  return data as { aiMove: number|null; newState: State; finished?: boolean; winner?: string; blackCount?: number; whiteCount?: number };
}
