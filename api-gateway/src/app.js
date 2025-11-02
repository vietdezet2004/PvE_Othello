// api-gateway/src/app.js
const express = require('express');
const cors = require('cors');
const { PORT } = require('./config/env');
const { sequelize } = require('./models');
const pveRoutes = require('./routes/pve.routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.use('/api', pveRoutes);
app.use(errorHandler);

async function bootstrap() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    app.listen(PORT, () => console.log(`[API Gateway] listening on :${PORT}`));
  } catch (e) {
    console.error('DB init failed:', e);
    process.exit(1);
  }
}

bootstrap();
