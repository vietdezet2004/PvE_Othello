// src_api_gateway/src/config/db.js
const { Sequelize } = require('sequelize');
const {
  DATABASE_URL,
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASS,
  DB_NAME
} = require('./env');

function sanitizeDsn(dsn) {
  if (!dsn) return dsn;
  return dsn.replace(/:\/\/([^:]+):([^@]+)@/, '://$1:****@');
}

// Cấu hình dùng chung cho mọi kết nối
const commonOpts = {
  dialect: 'mysql',
  logging: false,

  // ⭐ Quan trọng: ép session MySQL ở +07:00
  timezone: '+07:00',

  // Trả DATETIME/TIMESTAMP dạng chuỗi "YYYY-MM-DD HH:mm:ss"
  // để tránh driver tự đổi múi giờ ngầm
  dialectOptions: {
    dateStrings: true,
    typeCast: (field, next) => {
      if (field.type === 'DATETIME' || field.type === 'TIMESTAMP') {
        return field.string();
      }
      return next();
    }
  }
};

let sequelize;
if (DATABASE_URL) {
  console.log('[DB] Using DSN:', sanitizeDsn(DATABASE_URL));
  sequelize = new Sequelize(DATABASE_URL, commonOpts);
} else {
  console.log('[DB] Using parts:', {
    host: DB_HOST || '127.0.0.1',
    port: Number(DB_PORT || 3306),
    user: DB_USER || '(empty)',
    db: DB_NAME
  });
  if (!DB_USER || !DB_NAME) {
    throw new Error(
      'Missing DB_USER or DB_NAME. Check your .env in api-gateway/'
    );
  }
  sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
    host: DB_HOST || '127.0.0.1',
    port: Number(DB_PORT || 3306),
    ...commonOpts
  });
}

module.exports = { sequelize };
