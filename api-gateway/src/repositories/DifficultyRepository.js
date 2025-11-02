// api-gateway/src/repositories/DifficultyRepository.js
const { PvEDifficulty } = require('../models');

class DifficultyRepository {
  async listAll() {
    const rows = await PvEDifficulty.findAll({ order: [['name','ASC']] });
    return rows.map(r => r.toJSON());
  }
  async getByCode(code) {
    const row = await PvEDifficulty.findByPk(code);
    return row ? row.toJSON() : null;
  }
}

module.exports = DifficultyRepository;
