// api-gateway/src/repositories/MatchRepository.js
const { randomUUID } = require('crypto');
const { PvEMatch } = require('../models');

class MatchRepository {
  async create({ userId, diffCode, initialState, userColor }) {
    const id = randomUUID();
    await PvEMatch.create({
      id,
      user_id: userId || null,
      pve_difficultycode: diffCode,
      user_color: userColor,
      state: initialState,
      started_at: new Date()
    });
    return { id };
  }

  async get(id) {
    const row = await PvEMatch.findByPk(id);
    return row ? row.toJSON() : null;
  }

  async saveState(id, newState) {
    await PvEMatch.update({ state: newState }, { where: { id } });
    return this.get(id);
  }

  async finish(id, summary) {
    const { winner, blackCount, whiteCount } = summary;
    await PvEMatch.update({
      finished_at: new Date(),
      winner,
      black_count: blackCount,
      white_count: whiteCount
    }, { where: { id } });
    return this.get(id);
  }
}

module.exports = MatchRepository;
