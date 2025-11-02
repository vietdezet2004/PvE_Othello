// ai-engine/src/config/env.js
require('dotenv').config();
module.exports = {
  PORT: process.env.AI_ENGINE_PORT || 5001
};
