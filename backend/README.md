# JavaMastery Backend — Java 21 + Spring Boot 3.4 + MySQL 8 + STOMP WebSockets

This folder contains the complete, production-ready Java Spring Boot backend for **JavaMastery**.

## Architecture
- **Java 21 & Spring Boot 3.4.2** (`pom.xml`)
- **MySQL 8.x** normalized 27-table schema (`src/main/resources/db/schema.sql`, `data.sql`)
- **Spring Security + JWT (`jjwt`)** with BCrypt password hashing (`SecurityConfig.java`, `JwtService.java`)
- **STOMP over WebSockets** for real-time BattleZone multiplayer coding competitions (`WebSocketConfig.java`, `CompetitionEngineService.java`, `CompetitionWsController.java`)
- **Anti-Cheating Guarantees**:
  - Quiz & competition answers are graded exclusively on the server (`QuizService.java`, `CompetitionEngineService.java`).
  - `correctOptionId` is stripped from payloads until the question window closes.
  - Duplicate and late submissions are rejected via DB unique constraints and server timestamps.
  - Deterministic tie-breaking: `totalPoints DESC -> correctCount DESC -> totalResponseMs ASC -> joinedAt ASC`.

## Running Locally
1. **Create MySQL Database & Seed Data**:
   ```bash
   mysql -u root -p < src/main/resources/db/schema.sql
   mysql -u root -p < src/main/resources/db/data.sql
   ```
2. **Configure Environment Variables** (copy `.env.example` to `.env` or export in shell):
   ```bash
   export DB_HOST=localhost
   export DB_PORT=3306
   export DB_NAME=javamastery
   export DB_USERNAME=javamastery_user
   export DB_PASSWORD=your_mysql_password
   export JWT_SECRET=your_256_bit_minimum_32_char_secret_key_here
   export CORS_ALLOWED_ORIGINS=http://localhost:3000
   ```
3. **Run Spring Boot**:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   Spring Boot starts on `http://localhost:8080`.
4. **Connect React Frontend**:
   In the root project `.env`, set:
   ```bash
   VITE_API_BASE_URL=http://localhost:8080
   VITE_WS_URL=ws://localhost:8080/ws
   ```
   Then run `npm run dev` in the root folder.
