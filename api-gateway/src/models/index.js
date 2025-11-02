// api-gateway/src/models/index.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  username: { type: DataTypes.STRING(100), unique: true, allowNull: false },
  email: { type: DataTypes.STRING(190), unique: true },
  password_hash: { type: DataTypes.STRING(190), allowNull: false },
  display_name: { type: DataTypes.STRING(190) },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, { tableName: 'users', timestamps: false });

const PvEDifficulty = sequelize.define('PvEDifficulty', {
  code: { type: DataTypes.STRING(40), primaryKey: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
  algorithm: { type: DataTypes.STRING(40), allowNull: false },
  calculate_time_ms: { type: DataTypes.INTEGER },
  outcome_depth: { type: DataTypes.INTEGER },
  time_ms: { type: DataTypes.INTEGER },
  max_rollout: { type: DataTypes.INTEGER },
  explore_c: { type: DataTypes.FLOAT },
}, { tableName: 'pve_difficulty', timestamps: false });

const PvEMatch = sequelize.define('PvEMatch', {
  id: { type: DataTypes.STRING(36), primaryKey: true },
  user_id: { type: DataTypes.INTEGER, allowNull: true },
  pve_difficultycode: { type: DataTypes.STRING(40), allowNull: false },
  user_color: { type: DataTypes.ENUM('BLACK','WHITE'), allowNull: false },
  started_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  finished_at: { type: DataTypes.DATE },
  winner: { type: DataTypes.ENUM('USER','AI','DRAW') },
  black_count: { type: DataTypes.INTEGER },
  white_count: { type: DataTypes.INTEGER },
  state: { type: DataTypes.JSON },
}, { tableName: 'pve_match', timestamps: false });

PvEMatch.belongsTo(PvEDifficulty, { foreignKey: 'pve_difficultycode', targetKey: 'code' });
PvEMatch.belongsTo(User, { foreignKey: 'user_id' });

module.exports = { sequelize, User, PvEDifficulty, PvEMatch };
