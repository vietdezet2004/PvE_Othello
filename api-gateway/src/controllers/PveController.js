// api-gateway/src/controllers/PveController.js
'use strict';

class PveController {
  constructor({ pveService }) {
    this.pveService = pveService;
    this.listDifficulties = this.listDifficulties.bind(this);
    this.createMatch = this.createMatch.bind(this);
    this.getMatch = this.getMatch.bind(this);
    this.playerMove = this.playerMove.bind(this);
    this.getLegal = this.getLegal.bind(this);
    this.aiMove = this.aiMove.bind(this);
  }

  async listDifficulties(_req, res, next) {
    try {
      res.json(await this.pveService.listDifficulties());
    } catch (e) {
      next(e);
    }
  }

  async createMatch(req, res, next) {
    try {
      const { diffCode, userColor } = req.body;
      const userId = req.user?.id ?? null;
      const data = await this.pveService.createMatch({
        userId,
        diffCode,
        userColor
      });
      res.status(201).json(data);
    } catch (e) {
      next(e);
    }
  }

  async getMatch(req, res, next) {
    try {
      res.json(await this.pveService.getMatch({ matchId: req.params.id }));
    } catch (e) {
      next(e);
    }
  }

  async getLegal(req, res, next) {
    try {
      res.json(await this.pveService.getLegal({ matchId: req.params.id }));
    } catch (e) {
      next(e);
    }
  }

  async playerMove(req, res, next) {
    try {
      const { pos, twoStep } = req.body || {};
      const data = await this.pveService.playerMove({
        matchId: req.params.id,
        pos,
        twoStep: !!twoStep
      });
      res.json(data);
    } catch (e) {
      next(e);
    }
  }

  async aiMove(req, res, next) {
    try {
      res.json(await this.pveService.aiMove({ matchId: req.params.id }));
    } catch (e) {
      next(e);
    }
  }
}

module.exports = PveController;
