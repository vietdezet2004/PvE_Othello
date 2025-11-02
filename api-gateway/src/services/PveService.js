// api-gateway/src/services/PveService.js
'use strict';

const path = require('path');
const AiEngineClient = require('./AiEngineClient');
const core = require(path.resolve(__dirname, '../../../shared/othello-core'));

function ensureState(raw) {
  const s = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return typeof core.restoreState === 'function' ? core.restoreState(s) : s;
}
const toNum = x => (typeof x === 'number' ? x : Number(x));

class PveService {
  constructor({ difficultyRepo, matchRepo }) {
    this.difficultyRepo = difficultyRepo;
    this.matchRepo = matchRepo;
  }

  async listDifficulties() {
    return this.difficultyRepo.listAll();
  }

  async createMatch({ userId, diffCode, userColor }) {
    const diff = await this.difficultyRepo.getByCode(diffCode);
    if (!diff) throw new Error('Invalid difficulty');

    let state = core.newMap();
    state.userColor = userColor;

    // Nếu chọn WHITE → máy (BLACK) đi trước
    let aiMove = null;
    if (userColor === 'WHITE') {
      try {
        const r = await AiEngineClient.compute({
          boardState: state,
          side: 'BLACK',
          algo: diff.algorithm,
          params: diff
        });
        if (typeof r.move === 'number') {
          aiMove = r.move;
          state = core.doMove(state, aiMove);
        } else {
          // máy không có nước -> pass
          state.side = 'WHITE';
        }
      } catch (e) {
        throw new Error(`AI Engine unavailable: ${e.message || e}`);
      }
    }

    const { id } = await this.matchRepo.create({
      userId,
      diffCode,
      initialState: state,
      userColor
    });
    return { matchId: id, state, aiMove };
  }

  async getMatch({ matchId }) {
    const m = await this.matchRepo.get(matchId);
    if (!m) throw new Error('Match not found');
    return {
      id: m.id,
      state: ensureState(m.state),
      userColor: m.user_color,
      diffCode: m.pve_difficultycode
    };
  }

  async getLegal({ matchId }) {
    const m = await this.matchRepo.get(matchId);
    if (!m) throw new Error('Match not found');
    const s = ensureState(m.state);
    return { side: s.side, legal: core.findLegalMoves(s) };
  }

  // two-step: nếu client gửi twoStep=true thì chỉ áp dụng nước người chơi, không gọi AI
  async playerMove({ matchId, pos, twoStep }) {
    const m = await this.matchRepo.get(matchId);
    if (!m) throw new Error('Match not found');

    const current = ensureState(m.state);
    const move = toNum(pos);

    const legal = core.findLegalMoves(current);
    if (!legal.includes(move)) throw new Error('Illegal move');

    // 1) Người chơi đi
    let newState = core.doMove(current, move);
    newState.userColor = m.user_color || newState.userColor;

    // 2) Kết thúc?
    let oc = core.outcome(newState);
    if (oc.finished) {
      await this.matchRepo.finish(matchId, oc);
      await this.matchRepo.saveState(matchId, newState);
      return twoStep
        ? { afterPlayer: newState, finished: true, ...oc }
        : { newState, finished: true, ...oc };
    }

    // 3) Nếu twoStep=true → lưu & trả về chỉ trạng thái sau khi người chơi đi
    if (twoStep) {
      await this.matchRepo.saveState(matchId, newState);
      return { afterPlayer: newState, finished: false };
    }

    // 4) Mặc định (one-step): tới lượt AI thì gọi AI luôn
    if (newState.side !== (m.user_color || 'BLACK')) {
      const diff = await this.difficultyRepo.getByCode(m.pve_difficultycode);
      const { move: aiMove } = await AiEngineClient.compute({
        boardState: newState,
        side: newState.side,
        algo: diff.algorithm,
        params: diff
      });

      if (typeof aiMove === 'number') newState = core.doMove(newState, aiMove);
      else newState.side = m.user_color || 'BLACK'; // AI pass

      newState.userColor = m.user_color || newState.userColor;

      oc = core.outcome(newState);
      if (oc.finished) await this.matchRepo.finish(matchId, oc);
    }

    await this.matchRepo.saveState(matchId, newState);
    return { newState, finished: !!oc.finished, ...oc };
  }

  // Bước AI đi (dùng ở two-step sau khi delay 1s)
  async aiMove({ matchId }) {
    const m = await this.matchRepo.get(matchId);
    if (!m) throw new Error('Match not found');

    let s = ensureState(m.state);
    // Nếu đang tới lượt người chơi thì không cho AI đi
    if (s.side === (m.user_color || 'BLACK'))
      return { aiMove: null, newState: s, finished: false };

    const diff = await this.difficultyRepo.getByCode(m.pve_difficultycode);
    const { move: aiMove } = await AiEngineClient.compute({
      boardState: s,
      side: s.side,
      algo: diff.algorithm,
      params: diff
    });

    if (typeof aiMove === 'number') s = core.doMove(s, aiMove);
    else s.side = m.user_color || 'BLACK'; // AI pass

    s.userColor = m.user_color || s.userColor;

    const oc = core.outcome(s);
    if (oc.finished) await this.matchRepo.finish(matchId, oc);

    await this.matchRepo.saveState(matchId, s);
    return {
      aiMove: typeof aiMove === 'number' ? aiMove : null,
      newState: s,
      finished: !!oc.finished,
      ...oc
    };
  }
}

module.exports = PveService;
