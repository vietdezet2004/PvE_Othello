// shared/othello-core.js
const SIZE = 8;
const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1], // N S W E
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1] // NW NE SW SE
];

function idx(r, c) {
  return r * SIZE + c;
}
function rc(i) {
  return [Math.floor(i / SIZE), i % SIZE];
}
function onBoard(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

// map: 64 phần tử: 1 = BLACK, -1 = WHITE, 0 = trống
function cloneState(s) {
  return JSON.parse(JSON.stringify(s));
}

function newMap() {
  const map = Array(64).fill(0);
  // 4 quân giữa bàn: (3,3) W, (3,4) B, (4,3) B, (4,4) W theo chuẩn
  map[idx(3, 3)] = -1; // WHITE
  map[idx(3, 4)] = 1; // BLACK
  map[idx(4, 3)] = 1; // BLACK
  map[idx(4, 4)] = -1; // WHITE
  return finalize({
    map,
    side: 'BLACK',
    black: 2,
    white: 2,
    space: 64 - 4
  });
}

function finalize(state) {
  // Đếm lại cho chắc (nếu cần)
  let b = 0,
    w = 0,
    s = 0;
  state.map.forEach(v => {
    if (v === 1) b++;
    else if (v === -1) w++;
    else s++;
  });
  state.black = b;
  state.white = w;
  state.space = s;
  return state;
}

function restoreState(payload) {
  // Nhận payload từ DB/Client và đảm bảo field cần thiết tồn tại
  const s = cloneState(payload);
  if (!s.map || s.map.length !== 64) throw new Error('Invalid board state');
  if (!s.side) s.side = 'BLACK';
  return finalize(s);
}

function sideToVal(side) {
  return side === 'BLACK' ? 1 : -1;
}
function opposite(side) {
  return side === 'BLACK' ? 'WHITE' : 'BLACK';
}

function canFlipDir(map, r, c, dr, dc, me) {
  let i = r + dr,
    j = c + dc,
    seenOpponent = false;
  while (onBoard(i, j)) {
    const v = map[idx(i, j)];
    if (v === 0) return false;
    if (v === -me) {
      seenOpponent = true;
      i += dr;
      j += dc;
      continue;
    }
    if (v === me) return seenOpponent; // kẹp được ít nhất 1 quân đối thủ
  }
  return false;
}

function findLegalMoves(state) {
  const me = sideToVal(state.side);
  const res = [];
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

function applyDir(map, r, c, dr, dc, me) {
  // trả về số quân lật được theo hướng này và lật tại chỗ
  let i = r + dr,
    j = c + dc;
  const toFlip = [];
  while (onBoard(i, j)) {
    const v = map[idx(i, j)];
    if (v === 0) return 0; // hở, không kẹp
    if (v === me) {
      // chốt: lật các ô kẹp giữa
      for (const [fr, fc] of toFlip) map[idx(fr, fc)] = me;
      return toFlip.length;
    }
    // là quân đối thủ
    toFlip.push([i, j]);
    i += dr;
    j += dc;
  }
  return 0;
}

function doMove(state, pos) {
  const legal = findLegalMoves(state);
  if (!legal.includes(pos)) return state; // hoặc throw Error('Illegal move') tuỳ server

  const s = cloneState(state);
  const me = sideToVal(s.side);
  const r = Math.floor(pos / SIZE);
  const c = pos % SIZE;
  s.map[idx(r, c)] = me;
  let flipped = 0;
  for (const [dr, dc] of DIRS) {
    flipped += applyDir(s.map, r, c, dr, dc, me);
  }
  // cập nhật đếm
  finalize(s);
  // đổi lượt
  s.side = opposite(s.side);

  // nếu đối thủ không có nước, check pass
  const oppMoves = findLegalMoves(s);
  if (oppMoves.length === 0) {
    s.side = opposite(s.side); // pass lại cho mình
  }
  return s;
}

function hasAnyMove(state, side) {
  const s = cloneState(state);
  s.side = side || s.side;
  return findLegalMoves(s).length > 0;
}

function outcome(state) {
  const s = finalize(cloneState(state));
  const noSpace = s.space === 0;
  const blackHas = hasAnyMove(s, 'BLACK');
  const whiteHas = hasAnyMove(s, 'WHITE');
  const noMove = !blackHas && !whiteHas;

  if (noSpace || noMove) {
    const { black: bc, white: wc } = s;
    let winner = 'DRAW';
    if (bc > wc) winner = 'BLACK';
    else if (wc > bc) winner = 'WHITE';
    return {
      finished: true,
      winner:
        winner === 'BLACK'
          ? state.userColor === 'BLACK'
            ? 'USER'
            : 'AI'
          : winner === 'WHITE'
          ? state.userColor === 'WHITE'
            ? 'USER'
            : 'AI'
          : 'DRAW',
      blackCount: bc,
      whiteCount: wc
    };
  }
  return { finished: false };
}

module.exports = {
  // API chính
  newMap,
  restoreState,
  findLegalMoves,
  doMove,
  hasAnyMove,
  outcome,
  // Alias tương thích với AI cũ
  findLocation: findLegalMoves,
  doLocation: doMove,
  dire: DIRS
};
