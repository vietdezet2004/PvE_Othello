// api-gateway/src/services/AiEngineClient.js
const { fetch } = require('../utils/http');
const { AI_ENGINE_URL } = require('../config/env');

class AiEngineClient {
  static async compute({ boardState, side, algo, params }) {
    const res = await fetch(`${AI_ENGINE_URL}/move`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boardState, side, algo, params })
    });
    if (!res.ok) throw new Error(`AI Engine ${res.status}`);
    return res.json(); // { move }
  }
}

module.exports = AiEngineClient;
