# JavaMastery — Gen-Z Coding Academy, BattleZone Arena & DevSpace

**LEARN → PRACTICE → COMPETE → BUILD → BECOME INDUSTRY READY.**

## Architecture Overview
1. **Frontend (`/src`)**: React 19, TypeScript, Tailwind CSS v4, React Router, Axios, Framer Motion (`motion/react`), Lucide Icons, and STOMP/WebSocket client.
   - **Core Java (35 Chapters)**, **Advanced Java (30 Chapters)**, **SQL & MySQL (24 Chapters)**, **React JS (24 Chapters)** = **113 Interactive Chapters** + **113 Topic Quizzes**.
   - **BattleZone Coding Arena**: Real-time WebSocket multiplayer rooms, synchronized server timers, speed-bonus scoring, deterministic tie-breaking, podium celebration, and SVG certificate export.
   - **DevSpace**: 6 industry Spring Boot + MySQL + React projects with 33 step-by-step modules each.
   - **XP Universe & Community**: 8 developer levels, 8 achievements, daily missions, 28-day streak calendar, global leaderboard, Hall of Fame, and discussion boards.
2. **Production Java Backend (`/backend`)**: Complete Java 21 + Spring Boot 3.4 + Spring Security + JWT + STOMP WebSocket + Spring Data JPA + 27-table normalized MySQL 8 schema (`/backend/src/main/resources/db/schema.sql`).
3. **AI Studio Preview Server (`server.ts`)**: Express + `ws` adapter serving the identical REST & WebSocket API contracts on port 3000 when running inside an environment without local `java`/`mvn`/`mysql` runtimes.

## Connecting to the Spring Boot + MySQL Backend
See `/backend/README.md` for full MySQL setup and `mvn spring-boot:run` instructions. Once Spring Boot is running on port `8080`, set in `.env`:
```env
VITE_API_BASE_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080/ws
```
Then run `npm run dev`.
