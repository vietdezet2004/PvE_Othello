// api-gateway/src/routes/pve.routes.js
'use strict';

const express = require('express');
const DifficultyRepository = require('../repositories/DifficultyRepository');
const MatchRepository = require('../repositories/MatchRepository');
const PveService = require('../services/PveService');
const PveController = require('../controllers/PveController');

const difficultyRepo = new DifficultyRepository();
const matchRepo = new MatchRepository();
const pveService = new PveService({ difficultyRepo, matchRepo });
const pveController = new PveController({ pveService });

const router = express.Router();

router.get('/pve/difficulties', pveController.listDifficulties);
router.post('/pve/matches', pveController.createMatch);
router.get('/pve/matches/:id', pveController.getMatch);
router.get('/pve/matches/:id/legal', pveController.getLegal);
router.post('/pve/matches/:id/player-move', pveController.playerMove);
router.post('/pve/matches/:id/ai-move', pveController.aiMove); // NEW

module.exports = router;
