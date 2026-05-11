# TechKraft Recruitment Assessment Tool

A high-quality internal dashboard for candidate scoring and review, built with FastAPI and React.

## 🚀 Quick Start

1. **Start the whole system**:
   ```bash
   docker-compose up --build
   ```
2. **Access the Application**:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:8000`
3. **Initialize Data**:
   - Click the **"Seed System"** button on the dashboard or run:
     ```bash
     curl -X POST http://localhost:8000/seed
     ```
   - **Default Admin**: `admin@techkraft.com` / `admin123`
   - **Default Reviewer**: `reviewer@techkraft.com` / `reviewer123`

## 🔍 Debugging Signal: In-Memory vs. Database Filtering

### The Issue
The provided snippet used `SELECT * FROM candidates` and filtered in Python.
- **Problem**: Fetches all rows into application memory before filtering.
- **Risk at Scale**: Causes **Memory Exhaustion (OOM)** and high network latency.
- **Correct Approach**: Use SQL `WHERE`, `LIMIT`, and `OFFSET` to perform filtering at the database level.

## 🏗️ Architecture Decision Record (ADR)

### 1. Choice of FastAPI & Async SQLAlchemy
- **Context**: Need a high-performance backend for real-time updates and AI integration.
- **Decision**: Used FastAPI with Async SQLAlchemy and `aiosqlite`.
- **Trade-off**: Increases complexity in database session management but allows for non-blocking I/O, which is critical for the SSE (Server-Sent Events) requirements.

### 2. SQLite for Persistence
- **Context**: Assignment requirement for DynamoDB-style or SQLite.
- **Decision**: Chose SQLite for ease of portability and setup within Docker.
- **Trade-off**: Not suitable for high-concurrency write scenarios, but ideal for internal tools and rapid prototyping.

### 3. JWT with Role-Based Access Control
- **Context**: Need to distinguish between Reviewers and Admins.
- **Decision**: Implemented JWT with role claims. Registration is hardcoded to `reviewer` to prevent role spoofing.
- **Trade-off**: Requires client-side token management, but provides a stateless and secure way to enforce permissions.

## 💡 Learning Reflection
One thing I refined during this task was the implementation of **SSE (Server-Sent Events)** with FastAPI's `StreamingResponse`. While WebSockets are common, SSE is often simpler for one-way score updates. Given more time, I would explore **Alembic** for robust database migrations and **Redis** for more efficient real-time event broadcasting.

## 🛠️ Tech Stack
- **Backend**: Python 3.11, FastAPI, SQLAlchemy (Async), SQLite, JWT.
- **Frontend**: React 18, Vite, Lucide Icons, Axios.
- **Infrastructure**: Docker, Docker Compose.

## 🛡️ Responsibility Checks
- **Soft Delete**: Implemented via `deleted_at` and `archived` status. Hard deletes are never performed.
- **Security**: Credentials are kept in `.env.example`. Auth is strictly enforced on candidate endpoints.
- **Async AI**: The `/summary` endpoint simulates a 2s async LLM call with a loading state in the UI.

## 🛠️ Local Development (Manual)

1. **Backend**:
   ```bash
   cd backend
   uv sync
   uv run python main.py
   ```

2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   *Dashboard available at http://localhost:5173*
