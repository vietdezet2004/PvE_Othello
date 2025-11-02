// api-gateway/src/config/env.js
require('dotenv').config();
module.exports = {
  PORT: process.env.API_GATEWAY_PORT || 4000,
  AI_ENGINE_URL: process.env.AI_ENGINE_URL || 'http://localhost:5001/api',
  DATABASE_URL: process.env.DATABASE_URL,
  DB_HOST: process.env.DB_HOST,
  DB_PORT: process.env.DB_PORT,
  DB_USER: process.env.DB_USER,
  DB_PASS: process.env.DB_PASS,
  DB_NAME: process.env.DB_NAME
};
