'use strict';

/**
 * AI_MCTS – Monte Carlo Tree Search for Othello/Reversi
 * API:
 *   const ai = new AI_MCTS();
 *   const move = ai.startSearch(map); // trả về ô (0..63) hoặc null
 */
function AI_MCTS() {
  var _this = this;

  _this.timeMs = 800; // ngân sách thời gian mỗi lượt
  _this.maxRollout = 100; // độ sâu rollout tối đa
  _this.exploreC = Math.SQRT2; // hệ số UCT

  // giữ tương thích nếu code ngoài đọc 2 biến này
  _this.calculateTime = _this.timeMs;
  _this.outcomeDepth = 0;

  // =============== Heuristic (cho rollout/leaf) ===============
  function evalHeuristic(m) {
    var rnd = [
      { s: 0, a: 1, b: 8, c: 9, dr: [1, 8] },
      { s: 7, a: 6, b: 15, c: 14, dr: [-1, 8] },
      { s: 56, a: 57, b: 48, c: 49, dr: [1, -8] },
      { s: 63, a: 62, b: 55, c: 54, dr: [-1, -8] }
    ];

    var corner = 0,
      steady = 0,
      uk = {};
    for (var i = 0, v; (v = rnd[i]), i < rnd.length; i++) {
      if (m[v.s] === 0) {
        corner += m[v.a] * -3;
        corner += m[v.b] * -3;
        corner += m[v.c] * -6;
      } else {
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
    }

    var frontier = 0;
    for (var p = 9; p <= 54; p += (p & 7) === 6 ? 3 : 1) {
      if (m[p] === 0) continue;
      for (var d = 0; d < 8; d++) {
        if (m[othe.dire(p, d)] === 0) {
          frontier -= m[p];
          break;
        }
      }
    }

    var mobility = (m.nextNum - m.prevNum) * m.side;
    var parity = m.space < 18 ? (m.space % 2 === 0 ? -m.side : m.side) : 0;

    var s = corner * 6 + steady * 11 + frontier * 2 + mobility * 2 + parity * 3;
    return s * m.side;
  }

  function normScore(v) {
    return Math.max(-1, Math.min(1, Math.tanh(v / 2000)));
  }

  // =============== Tiện ích state ===============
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

  function isTerminal(s) {
    othe.findLocation(s);
    return s.space === 0 || (s.nextNum === 0 && s.prevNum === 0);
  }

  function getMoves(s) {
    othe.findLocation(s);
    return s.nextIndex.slice();
  }

  // ✅ FIX: luôn gọi findLocation trước khi newMap để có m.next[move]
  function applyMove(s, mv) {
    othe.findLocation(s);
    if (mv == null) {
      var passState = cloneArrayState(s);
      passState.side = -s.side;
      passState.prevNum = s.nextNum;
      return passState;
    }
    return othe.newMap(s, mv);
  }

  function terminalReward(s) {
    var diff = s.black - s.white;
    var sign = diff > 0 ? 1 : diff < 0 ? -1 : 0;
    return sign * s.side;
  }

  // =============== Node & UCT ===============
  function Node(parent, move, key) {
    this.parent = parent || null;
    this.move = move || null;
    this.key = key || null;
    this.children = null;
    this.untried = null;
    this.N = 0;
    this.W = 0;
    this.Q = 0;
    this.terminal = false;
  }

  function uctSelect(node, C) {
    var best = null,
      bestUct = -Infinity;
    for (var i = 0; i < node.children.length; i++) {
      var ch = node.children[i];
      if (ch.N === 0) return ch;
      var uct = ch.Q + C * Math.sqrt(Math.log(node.N + 1) / ch.N);
      if (uct > bestUct) {
        bestUct = uct;
        best = ch;
      }
    }
    return best || node.children[0];
  }

  function nodeKey(s) {
    return s.key ? s.key[0] + ':' + s.key[1] : null;
  }

  var TT = new Map();
  function getOrCreateNode(parent, move, key) {
    if (key != null) {
      var hit = TT.get(key);
      if (!hit) {
        hit = new Node(parent, move, key);
        TT.set(key, hit);
      } else if (parent && !hit.parent) {
        hit.parent = parent;
        if (hit.move == null) hit.move = move;
      }
      if (parent) {
        parent.children = parent.children || [];
        if (parent.children.indexOf(hit) === -1) parent.children.push(hit);
      }
      return hit;
    } else {
      var n = new Node(parent, move, null);
      if (parent) {
        parent.children = parent.children || [];
        parent.children.push(n);
      }
      return n;
    }
  }

  // =============== Search ===============
  _this.startSearch = function (m) {
    var deadline = Date.now() + _this.timeMs;

    othe.findLocation(m);
    if (m.nextNum === 0) return null;
    if (m.space > 58 && m.nextNum)
      return m.nextIndex[(Math.random() * m.nextNum) >> 0];

    var root = getOrCreateNode(null, null, nodeKey(m));
    if (root.children === null && root.untried === null) {
      root.terminal = isTerminal(m);
      root.untried = root.terminal ? [] : getMoves(m);
    }

    while (Date.now() <= deadline) {
      // 1) Selection
      var path = [root];
      var state = m;
      var node = root;

      while (true) {
        if (node.terminal) break;
        if (node.untried && node.untried.length > 0) break;
        node = uctSelect(node, _this.exploreC);
        path.push(node);
        state = applyMove(state, node.move);
        if (node.terminal) break;
      }

      // 2) Expansion
      if (!node.terminal && node.untried && node.untried.length > 0) {
        var pick = (Math.random() * node.untried.length) | 0;
        var mv = node.untried.splice(pick, 1)[0];
        var next = applyMove(state, mv);

        var child = getOrCreateNode(node, mv, nodeKey(next));
        if (child.children === null && child.untried === null) {
          child.terminal = isTerminal(next);
          child.untried = child.terminal ? [] : getMoves(next);
        }
        node = child;
        path.push(node);
        state = next;
      }

      // 3) Simulation
      var reward = node.terminal
        ? terminalReward(state)
        : rollout(state, deadline);

      // 4) Backprop
      for (var i = path.length - 1; i >= 0; i--) {
        var nd = path[i];
        nd.N += 1;
        nd.W += reward;
        nd.Q = nd.W / nd.N;
        reward = -reward;
      }
    }

    if (!root.children || root.children.length === 0) return null;
    var best = root.children[0],
      bestN = -Infinity;
    for (var c = 0; c < root.children.length; c++) {
      var ch = root.children[c];
      if (ch.N > bestN) {
        bestN = ch.N;
        best = ch;
      }
    }
    return best.move;
  };

  function rollout(s, deadline) {
    var steps = 0,
      cur = s;
    while (!isTerminal(cur) && steps < _this.maxRollout) {
      if (Date.now() > deadline) break;

      var moves = getMoves(cur);
      if (!moves || moves.length === 0) {
        cur = applyMove(cur, null); // pass
        steps++;
        continue;
      }

      var choice = pickRolloutMove(cur, moves);
      cur = applyMove(cur, choice);
      steps++;
    }
    if (isTerminal(cur)) return terminalReward(cur);
    othe.findLocation(cur);
    return normScore(evalHeuristic(cur));
  }

  function pickRolloutMove(state, moves) {
    var corners = [0, 7, 56, 63];
    for (var i = 0; i < moves.length; i++)
      if (corners.indexOf(moves[i]) !== -1) return moves[i];

    // Bias nhẹ theo heuristic của trạng thái sau nước đó
    var scores = [],
      sum = 0;
    for (var j = 0; j < moves.length; j++) {
      var next = applyMove(state, moves[j]); // ✅ dùng applyMove (có findLocation)
      othe.findLocation(next);
      var sc = Math.exp(normScore(evalHeuristic(next))); // softmax
      scores.push(sc);
      sum += sc;
    }
    var r = Math.random() * sum,
      acc = 0;
    for (var k = 0; k < moves.length; k++) {
      acc += scores[k];
      if (r <= acc) return moves[k];
    }
    return moves[0];
  }
}

// Node export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AI_MCTS;
}
