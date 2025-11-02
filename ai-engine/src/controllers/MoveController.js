// ai-engine/src/controllers/MoveController.js
const MoveService = require('../services/MoveService');

class MoveController {
  static async postMove(req, res, next) {
    try {
      const result = MoveService.computeMove(req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = MoveController;
