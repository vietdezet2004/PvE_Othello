'use strict';

/**
 * AI_GeneticAlgorithm – Othello/Reversi
 * API tương thích Minimax:
 *   const ai = new AI_GeneticAlgorithm();
 *   const move = ai.startSearch(map);
 * Có train() (tuỳ chọn) để tinh chỉnh trọng số heuristic.
 */
function AI_GeneticAlgorithm() {
  var _this = this;

  _this.calculateTime = 1000; // thời gian suy nghĩ (ms)
  _this.outcomeDepth = 6; // độ sâu tối đa

  // Trọng số khởi tạo (chuẩn hoá từ Minimax hiện tại: [corner,steady,frontier,mobility,parity])
  var weights = normalize([6, 11, 2, 2, 3]);

  // Cấu hình GA đơn giản để tinh chỉnh nhanh (tuỳ chọn)
  var GA = {
    populationSize: 36,
    eliteCount: 4,
    mutationRate: 0.25,
    mutationSigma: 0.12,
    crossoverRate: 0.9,
    rng: mulberry32(20250922)
  };

  var outTime;

  // ---- RNG & helpers ----
  function mulberry32(seed) {
    var t = seed >>> 0;
    return function () {
      t |= 0;
      t = (t + 0x6d2b79f5) | 0;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gaussian(rng) {
    var u = Math.max(1e-9, rng());
    var v = Math.max(1e-9, rng());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function normalize(w) {
    var s = Math.sqrt(w.reduce((a, x) => a + x * x, 0)) || 1;
    return w.map(x => x / s);
  }

  // ---- Đặc trưng giống Minimax của bạn ----
  function features(m) {
    // Góc + ổn định trên biên theo 4 cụm góc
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

    // Frontier: quân giáp ô trống – càng ít càng tốt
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

    // Mobility: (số nước hiện tại - số nước trước) * chiều người sắp đi
    var mobility = (m.nextNum - m.prevNum) * m.side;

    // Parity đơn giản cuối ván
    var parity = m.space < 18 ? (m.space % 2 === 0 ? -m.side : m.side) : 0;

    return [corner, steady, frontier, mobility, parity];
  }

  function evaluate(m) {
    var f = features(m);
    var v = 0;
    for (var i = 0; i < 5; i++) v += f[i] * weights[i];
    return v * m.side; // giá trị theo góc nhìn người sắp đi
  }

  // ---- Negamax + Alpha-Beta + time cutoff ----
  _this.startSearch = function (m) {
    outTime = Date.now() + _this.calculateTime;

    othe.findLocation(m);
    if (m.nextNum == 0) return null;

    // mở đầu: chọn nhanh 1 nước ngẫu nhiên nếu còn rất nhiều ô trống
    if (m.space > 58 && m.nextNum) {
      return m.nextIndex[(Math.random() * m.nextNum) >> 0];
    }

    var bestMove = null,
      bestVal = -Infinity;
    var maxDepth = Math.min(_this.outcomeDepth, m.space);

    // Sắp xếp sơ bộ: ưu tiên góc + mobility
    var ordered = m.nextIndex
      .slice(0)
      .map(function (mv) {
        var child = othe.newMap(m, mv);
        othe.findLocation(child);
        var f = features(child);
        return { mv: mv, key: f[0] * 1.5 + f[3] };
      })
      .sort(function (a, b) {
        return b.key - a.key;
      });

    var alpha = -Infinity,
      beta = Infinity;
    for (var i = 0; i < ordered.length; i++) {
      var n = ordered[i].mv;
      var ch = othe.newMap(m, n);
      var v = -negamax(ch, maxDepth - 1, -beta, -alpha);
      if (v > bestVal) {
        bestVal = v;
        bestMove = n;
      }
      if (bestVal > alpha) alpha = bestVal;
      if (Date.now() > outTime) break;
    }

    if (bestMove == null && m.nextIndex && m.nextIndex.length)
      bestMove = m.nextIndex[0];
    return bestMove;
  };

  function negamax(m, depth, alpha, beta) {
    if (Date.now() > outTime) return evaluate(m);
    if (m.space === 0) return outcome(m);
    if (depth <= 0) return evaluate(m);

    othe.findLocation(m);
    if (m.nextNum === 0) {
      if (m.prevNum === 0) return outcome(m); // kết thúc thật sự
      // pass – đổi lượt, không giảm depth
      var passState = cloneArrayState(m);
      passState.side = -m.side;
      passState.prevNum = m.nextNum;
      return -negamax(passState, depth, -beta, -alpha);
    }

    // move ordering theo đánh giá cục bộ
    var ordered = m.nextIndex
      .slice(0)
      .map(function (mv) {
        var ch = othe.newMap(m, mv);
        return { mv: mv, score: evaluate(ch) };
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });

    var best = -Infinity;
    for (var i = 0; i < ordered.length; i++) {
      var n = ordered[i].mv;
      var ch = othe.newMap(m, n);
      var v = -negamax(ch, depth - 1, -beta, -alpha);
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break; // alpha-beta cut
      if (Date.now() > outTime) break; // hết thời gian
    }
    return best;
  }

  function sgn(n) {
    return n > 0 ? 1 : n < 0 ? -1 : 0;
  }

  function outcome(m) {
    var s = m.black - m.white;
    if (_this.outcomeDepth >= 15) return sgn(s) * 10000 * m.side;
    return (s + m.space * sgn(s)) * 10000 * m.side;
  }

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

  // ---- GA train (nhanh, tuỳ chọn) ----
  // Gọi: ai.train({ generations: 6, populationSize: 24 })
  _this.train = function (cfg) {
    cfg = cfg || {};
    var generations = cfg.generations || 10;
    var populationSize = cfg.populationSize || GA.populationSize;
    var rng = GA.rng;

    // Tạo quần thể quanh trọng số hiện tại
    var pop = [];
    for (var i = 0; i < populationSize; i++) {
      var w = weights.map(function (x) {
        return x + gaussian(rng) * 0.1;
      });
      pop.push(normalize(w));
    }
    pop[0] = weights.slice(); // giữ 1 cá thể gốc

    var baseline = weights.slice();

    for (var g = 0; g < generations; g++) {
      // Đánh giá nhanh bằng so sánh evaluate trên các trạng thái trung cuộc ngẫu nhiên
      var scored = pop
        .map(function (w) {
          return { w: w, f: quickFitness(w, baseline, 24) };
        })
        .sort(function (a, b) {
          return b.f - a.f;
        });

      // elitism
      var next = [];
      for (var e = 0; e < Math.min(GA.eliteCount, scored.length); e++)
        next.push(scored[e].w);

      // lai + đột biến
      while (next.length < populationSize) {
        var p1 = tournament(scored, 3).w;
        var p2 = tournament(scored, 3).w;
        var child =
          rng() < GA.crossoverRate ? blend(p1, p2, 0.5, rng) : p1.slice();
        for (var k = 0; k < child.length; k++) {
          if (rng() < GA.mutationRate)
            child[k] += gaussian(rng) * GA.mutationSigma;
        }
        next.push(normalize(child));
      }
      pop = next;
    }

    // Chọn tốt nhất cuối cùng
    var best = pop[0],
      bestF = -Infinity;
    for (var i2 = 0; i2 < pop.length; i2++) {
      var f2 = quickFitness(pop[i2], baseline, 48);
      if (f2 > bestF) {
        bestF = f2;
        best = pop[i2];
      }
    }
    weights = best.slice();
    return weights.slice();
  };

  // ---- GA utilities ----
  function blend(a, b, alpha, rng) {
    var out = new Array(a.length);
    for (var i = 0; i < a.length; i++) {
      var lo = Math.min(a[i], b[i]),
        hi = Math.max(a[i], b[i]);
      var range = hi - lo;
      var L = lo - alpha * range,
        H = hi + alpha * range;
      out[i] = L + (H - L) * rng();
    }
    return normalize(out);
  }

  function tournament(arr, k) {
    var best = null;
    for (var i = 0; i < k; i++) {
      var x = arr[(Math.random() * arr.length) >> 0];
      if (!best || x.f > best.f) best = x;
    }
    return best;
  }

  function quickFitness(w, baseline, samples) {
    var total = 0;
    for (var s = 0; s < samples; s++) {
      var m = randomMidgame();
      var fw = evalWith(m, w);
      var fb = evalWith(m, baseline);
      total += Math.tanh((fw - fb) / 2000); // nén biên cho ổn định
    }
    return total / samples;
  }

  function evalWith(m, w) {
    var f = features(m);
    var v = 0;
    for (var i = 0; i < 5; i++) v += f[i] * w[i];
    return v * m.side;
  }

  function randomMidgame() {
    // Tạo state giống engine hiện tại rồi rollout ngẫu nhiên vài bước
    var map = [];
    for (var i = 0; i < 64; i++) map[i] = 0;
    map[28] = map[35] = 1;
    map[27] = map[36] = -1;
    map.black = map.white = 2;
    map.space = 60;
    map.frontier = [];
    var tk = [18, 19, 20, 21, 26, 29, 34, 37, 42, 43, 44, 45];
    for (var k = 0; k < 12; k++) map.frontier[tk[k]] = true;
    map.side = Math.random() < 0.5 ? 1 : -1;
    map.newPos = -1;
    map.newRev = [];
    map.nextIndex = [];
    map.next = {};
    map.nextNum = 0;
    map.prevNum = 0;
    map.key = [0, 0];

    var steps = 8 + ((Math.random() * 5) | 0);
    for (var s = 0; s < steps; s++) {
      othe.findLocation(map);
      if (map.nextNum === 0) {
        if (map.prevNum === 0) break;
        map.side = -map.side; // pass
        continue;
      }
      var mv = map.nextIndex[(Math.random() * map.nextNum) | 0];
      map = othe.newMap(map, mv);
    }
    othe.findLocation(map);
    return map;
  }
}

// Hỗ trợ module
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AI_GeneticAlgorithm;
}
