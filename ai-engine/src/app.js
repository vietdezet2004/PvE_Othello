// ai-engine/src/app.js
const express = require('express');
const cors = require('cors');
const { PORT } = require('./config/env');
const moveRoutes = require('./routes/move.routes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

app.use('/api', moveRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'AI Engine error', detail: err.message });
});

app.listen(PORT, () => console.log(`[AI Engine] listening on :${PORT}`));
