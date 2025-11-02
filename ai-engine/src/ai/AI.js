'use strict';

/* AI Alpha–Beta thuần (không MTD/TT) */
function AI_AlphaBeta() {
  var _this = this;

  // Giới hạn thời gian mỗi nước (ms) & độ sâu tối đa
  _this.calculateTime = 1000;
  _this.outcomeDepth = 8; // 7–10 tuỳ máy

  var outTime; // deadline thời gian
  var maxDepth; // độ sâu cho ván hiện tại
  var outcomeCoarse = 15; // ngưỡng coi như tàn cuộc (giữ như AI gốc)

  // Trọng số heuristic (giống AI6 để so sánh công bằng)
  var weight = [6, 11, 2, 2, 3];

  // Góc & “X-square”
  var rnd = [
    { s: 0, a: 1, b: 8, c: 9, dr: [1, 8] },
    { s: 7, a: 6, b: 15, c: 14, dr: [-1, 8] },
    { s: 56, a: 57, b: 48, c: 49, dr: [1, -8] },
    { s: 63, a: 62, b: 55, c: 54, dr: [-1, -8] }
  ];

  function sgn(n) {
    return n > 0 ? 1 : n < 0 ? -1 : 0;
  }

  // ====== API chính ======
  _this.startSearch = function (m) {
    outTime = Date.now() + _this.calculateTime;

    // Nếu gần tàn cuộc, cho độ sâu = số ô trống
    maxDepth = Math.min(_this.outcomeDepth, m.space);

    // Đảm bảo đã tính nước đi hiện tại
    othe.findLocation(m);
    if (m.nextNum === 0) return null;

    var bestMove = null;
    var bestVal = -Infinity;

    // (Tuỳ chọn) sắp xếp nhẹ: ưu tiên các ô góc
    var moves = m.nextIndex.slice(0);
    moves.sort(function (a, b) {
      const cornerSet = new Set([0, 7, 56, 63]);
      const ca = cornerSet.has(a) ? -1 : 0;
      const cb = cornerSet.has(b) ? -1 : 0;
      return ca - cb;
    });

    for (var i = 0; i < moves.length; i++) {
      var n = moves[i];
      var v = -alphaBeta(othe.newMap(m, n), maxDepth - 1, -Infinity, Infinity);
      if (v > bestVal) {
        bestVal = v;
        bestMove = n;
      }
      if (Date.now() > outTime) break;
    }
    if (bestMove == null && m.nextIndex.length) bestMove = m.nextIndex[0];
    return bestMove;
  };

  // ====== Alpha–Beta với dạng Negamax ======
  function alphaBeta(m, depth, alpha, beta) {
    if (Date.now() > outTime) return evaluation(m);

    if (m.space === 0) return outcome(m);
    if (depth <= 0) return evaluation(m);

    // Cập nhật nước đi
    othe.findLocation(m);

    // Không có nước đi hợp lệ
    if (m.nextNum === 0) {
      if (m.prevNum === 0) return outcome(m); // cả hai bên bí → kết thúc
      // Pass: đổi lượt, giữ nguyên bàn (clone theo kiểu mảng!)
      var passState = cloneArrayState(m);
      passState.side = -m.side;
      passState.prevNum = m.nextNum; // 0
      return -alphaBeta(passState, depth, -beta, -alpha); // không giảm depth
    }

    // (Tuỳ chọn) order nhẹ: góc trước
    var moves = m.nextIndex.slice(0);
    moves.sort(function (a, b) {
      const cornerSet = new Set([0, 7, 56, 63]);
      const ca = cornerSet.has(a) ? -1 : 0;
      const cb = cornerSet.has(b) ? -1 : 0;
      return ca - cb;
    });

    for (var i = 0; i < moves.length; i++) {
      var n = moves[i];
      var v = -alphaBeta(othe.newMap(m, n), depth - 1, -beta, -alpha);
      if (v > alpha) {
        alpha = v;
        if (alpha >= beta) return alpha; // cắt tỉa beta
      }
    }
    return alpha;
  }

  // ====== Đánh giá ======
  function evaluation(m) {
    var corner = 0,
      steady = 0,
      uk = {};
    for (var i = 0, v; (v = rnd[i]), i < rnd.length; i++) {
      if (m[v.s] === 0) {
        corner += m[v.a] * -3;
        corner += m[v.b] * -3;
        corner += m[v.c] * -6;
        continue;
      }
      corner += m[v.s] * 15;
      steady += m[v.s];
      for (var k = 0; k < 2; k++) {
        if (uk[v.s + v.dr[k]]) continue;
        var eb = true,
          tmp = 0,
          j;
        for (j = 1; j <= 6; j++) {
          var t = m[v.s + v.dr[k] * j];
          if (t === 0) break;
          else if (eb && t === m[v.s]) steady += t;
          else {
            eb = false;
            tmp += t;
          }
        }
        if (j === 7 && m[v.s + v.dr[k] * 7] !== 0) {
          steady += tmp;
          uk[v.s + v.dr[k] * 6] = true;
        }
      }
    }

    var frontier = 0;
    for (var i = 9; i <= 54; i += (i & 7) === 6 ? 3 : 1) {
      if (m[i] === 0) continue;
      for (var j = 0; j < 8; j++)
        if (m[othe.dire(i, j)] === 0) {
          frontier -= m[i];
          break;
        }
    }

    var mobility = (m.nextNum - m.prevNum) * m.side;
    var parity = m.space < 18 ? (m.space % 2 === 0 ? -m.side : m.side) : 0;

    var rv =
      corner * weight[0] +
      steady * weight[1] +
      frontier * weight[2] +
      mobility * weight[3] +
      parity * weight[4];

    return rv * m.side;
  }

  // ====== Điểm cuối ván ======
  function outcome(m) {
    var s = m.black - m.white;
    if (maxDepth >= outcomeCoarse) return sgn(s) * 10000 * m.side;
    return (s + m.space * sgn(s)) * 10000 * m.side;
  }

  // ====== Clone state thành MẢNG (có slice) cho nước pass ======
  function cloneArrayState(m) {
    var c = Array.isArray(m) ? m.slice(0) : [];
    c.black = m.black;
    c.white = m.white;
    c.space = m.space;
    c.side = m.side;
    c.prevNum = m.prevNum;
    c.newPos = m.newPos;
    c.newRev = m.newRev ? m.newRev.slice(0) : [];
    c.nextIndex = [];
    c.next = {};
    c.frontier = m.frontier ? m.frontier.slice(0) : [];
    c.key = m.key && m.key.slice ? m.key.slice(0) : [0, 0];
    return c;
  }
}

// Hỗ trợ CommonJS (nếu cần)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AI_AlphaBeta;
}
