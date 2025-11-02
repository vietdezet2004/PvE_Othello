# Othello PvE – MVC (MySQL) Monorepo

This project splits into:
- **ai-engine/**: stateless AI service (AlphaBeta/MCTS/GA)
- **api-gateway/**: MVC API server (MySQL + Sequelize)
- **shared/**: Othello rules shared by both servers
- **db/**: MySQL schema & seed

## Quick start

1) **AI Engine**
```bash
cd ai-engine
npm i
npm run dev
```
2) **MySQL**
- Create database `othello`.
- Run `db/mysql_schema.sql` and `db/mysql_seed_difficulty.sql`.

3) **API Gateway**
```bash
cd api-gateway
cp ../.env.example .env   # adjust MySQL settings
npm i
npm run dev
```

---

## Client (React)
```
cd client
npm i
npm run dev
# app at http://localhost:5173, proxy /api -> http://localhost:4000
```
