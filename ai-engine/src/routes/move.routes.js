// ai-engine/src/routes/move.routes.js
const express = require('express');
const MoveController = require('../controllers/MoveController');

const router = express.Router();
router.post('/move', MoveController.postMove);
module.exports = router;
