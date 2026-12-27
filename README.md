# CricketBuzz — Live Cricket Score & Match Management Platform

Production-ready MERN stack platform for live cricket scores, match management, ball-by-ball commentary, and multi-role operations (Public Viewer, Match Conductor, Super Admin).

## Architecture

```text
cricketbuzz/
├── frontend/          # React (Vite) + Tailwind CSS + Socket.IO Client
├── backend/           # Node.js (ESM) + Express + Mongoose + Redis + Socket.IO
├── docker-compose.yml # MongoDB 7 (replica set rs0 for transactions) + Redis 7
├── .env.example       # Shared environment variable template
└── README.md
```

## Quick Start (Phase 1)

1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Start MongoDB (`rs0`) and Redis via Docker Compose:
   ```bash
   docker compose up -d
   ```
3. Install dependencies:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
4. Start backend and frontend in separate terminals:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
5. Verify health endpoint:
   - API: `http://localhost:5000/api/v1/health`
   - Web: `http://localhost:5173`

## Implementation Progress

- [x] Phase 1: Project setup, architecture & database/Redis connection
- [x] Phase 2: Authentication, registration & RBAC
- [x] Phase 3: Public homepage & match listing
- [x] Phase 4: Conductor dashboard
- [x] Phase 5: Team & player management
- [x] Phase 6: Match creation & toss
- [ ] Phase 7: Live scoring engine
- [ ] Phase 8: Socket.IO real-time updates
- [ ] Phase 9: Match details, scorecard & commentary
- [ ] Phase 10: Super Admin dashboard
- [ ] Phase 11: Security, testing & performance optimization
- [ ] Phase 12: Docker, CI/CD & AWS EC2 deployment
