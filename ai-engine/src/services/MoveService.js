'use strict';

const AI_AlphaBeta = require('../ai/AI');
const AI_MCTS = require('../ai/AI_mcts');
const AI_GA = require('../ai/AI_GeneticAlgorithm');

function cloneMap(arr) {
  return arr?.slice ? arr.slice(0) : Array.from(arr || []);
}
function countBW(map) {
  let b = 0,
    w = 0;
  for (const v of map) {
    if (v === 1) b++;
    else if (v === -1) w++;
  }
  return { black: b, white: w, space: 64 - b - w };
}
function toNumSide(side) {
  return side === 'BLACK' || side === 1 ? 1 : -1;
}
function toLegacyState(raw) {
  const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const map = cloneMap(s.map || []);
  const side = toNumSide(s.side);
  const { black, white, space } = countBW(map);
  return {
    map,
    side,
    black,
    white,
    space,
    nextIndex: [],
    nextNum: 0,
    next: {}
  };
}

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1]
];
function rc(i) {
  return [(i / 8) | 0, i % 8];
}
function onBoard(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}
function dire(i, j) {
  const [r, c] = rc(i),
    [dr, dc] = DIRS[j];
  const nr = r + dr,
    nc = c + dc;
  if (!onBoard(nr, nc)) return -1;
  return nr * 8 + nc;
}
function canFlipDir(map, r, c, dr, dc, me) {
  let i = r + dr,
    j = c + dc,
    seen = false;
  while (onBoard(i, j)) {
    const v = map[i * 8 + j];
    if (v === 0) return false;
    if (v === -me) {
      seen = true;
      i += dr;
      j += dc;
      continue;
    }
    if (v === me) return seen;
  }
  return false;
}
function legalMoves(state) {
  const me = state.side,
    res = [];
  for (let p = 0; p < 64; p++) {
    if (state.map[p] !== 0) continue;
    const [r, c] = rc(p);
    let ok = false;
    for (const [dr, dc] of DIRS) {
      if (canFlipDir(state.map, r, c, dr, dc, me)) {
        ok = true;
        break;
      }
    }
    if (ok) res.push(p);
  }
  return res;
}
function applyMove(state, pos) {
  if (pos == null) {
    const pass = { ...state, side: -state.side };
    const moves = legalMoves(pass);
    pass.nextIndex = moves.slice(0);
    pass.nextNum = moves.length;
    return pass;
  }
  const map = cloneMap(state.map);
  const me = state.side;
  const [r, c] = rc(pos);
  if (map[pos] !== 0) return state;
  for (const [dr, dc] of DIRS) {
    let i = r + dr,
      j = c + dc,
      path = [];
    while (onBoard(i, j)) {
      const idx = i * 8 + j,
        v = map[idx];
      if (v === 0) {
        path = [];
        break;
      }
      if (v === -me) {
        path.push(idx);
        i += dr;
        j += dc;
        continue;
      }
      if (v === me) {
        break;
      }
    }
    for (const k of path) map[k] = me;
  }
  map[pos] = me;
  const next = {
    map,
    side: -me,
    ...countBW(map),
    nextIndex: [],
    nextNum: 0,
    next: {}
  };
  const moves = legalMoves(next);
  next.nextIndex = moves.slice(0);
  next.nextNum = moves.length;
  return next;
}

// Shim 'othe' cho AI cũ
const othe = {
  dire,
  findLocation(s) {
    const moves = legalMoves(s);
    s.nextIndex = moves.slice(0);
    s.nextNum = moves.length;
    return moves;
  },
  newMap(s, mv) {
    return applyMove(s, mv);
  }
};
global.othe = othe;

class MoveService {
  computeMove({ boardState, side, algo, params }) {
    let state = toLegacyState(boardState);
    othe.findLocation(state); // đảm bảo có nextIndex/nextNum

    const pick = name => {
      switch ((name || 'ALPHABETA').toUpperCase()) {
        case 'MCTS':
          return new AI_MCTS();
        case 'GA':
          return new AI_GA();
        default:
          return new AI_AlphaBeta();
      }
    };

    let ai = pick(algo);

    // map params
    if (ai && params) {
      if (ai instanceof AI_AlphaBeta) {
        if (params.calculate_time_ms)
          ai.calculateTime = +params.calculate_time_ms;
        if (params.outcome_depth) ai.outcomeDepth = +params.outcome_depth;
      } else if (ai instanceof AI_MCTS) {
        if (params.time_ms) ai.timeMs = +params.time_ms;
        if (params.max_rollout) ai.maxRollout = +params.max_rollout;
        if (params.explore_c) ai.exploreC = +params.explore_c;
      } else if (ai instanceof AI_GA) {
        if (params.time_ms) ai.timeMs = +params.time_ms;
      }
    }

    let move = null;
    try {
      move = ai.startSearch(state);
    } catch (_e) {
      // fallback an toàn
      try {
        const backup = new AI_AlphaBeta();
        move = backup.startSearch(state);
      } catch {
        move = null;
      }
    }

    return { move: typeof move === 'number' ? move : null };
  }
}

module.exports = new MoveService();
