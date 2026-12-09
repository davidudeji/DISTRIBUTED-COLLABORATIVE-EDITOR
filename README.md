# Notionary — Collaborative Document Editor

This repository is an implementation of the [project specification](./project_spec.md):
a distributed, real-time, offline-first collaborative document platform.

## Current phase

**Phase 3: Real-Time Yjs Collaboration** is implemented.

The repository currently provides:

- Strict TypeScript monorepo configuration
- React + Vite web application
- Independent Node.js REST API service
- Independent WebSocket gateway service
- Shared TypeScript contracts
- Vitest test runner
- ESLint and Prettier configuration
- Environment template
- Architecture and phase documentation
- Rich-text document dashboard and editor
- Create, rename, reopen, autosave, and delete document flows
- PostgreSQL document repository with automatic migration
- Explicit in-memory fallback for development when PostgreSQL is unavailable

Feature implementation begins in Phase 1 only after Phase 0 acceptance is confirmed.

## Prerequisites

- Node.js 22+
- npm 10+
- PostgreSQL and Redis are planned for later phases

## Setup

```bash
cp .env.example .env
npm install
npm run build -w @mini-google-docs/shared
npm run dev
```

The services run at:

- Web: http://127.0.0.1:5173
- API: http://127.0.0.1:3001/health
- Gateway health: http://127.0.0.1:3002/health
- Gateway WebSocket: ws://127.0.0.1:3002/ws

## Commands

| Command                | Purpose                          |
| ---------------------- | -------------------------------- |
| `npm run dev`          | Start web, API, and gateway      |
| `npm run build`        | Build every workspace            |
| `npm run typecheck`    | Run strict workspace type checks |
| `npm run test`         | Run automated tests              |
| `npm run lint`         | Run lint checks                  |
| `npm run format:check` | Verify formatting                |

## Repository layout

```text
apps/
  web/       React frontend
  api/       REST API
  gateway/   WebSocket gateway
packages/
  shared/    Cross-service TypeScript types
docs/        Architecture and engineering documentation
```

## Security note

The repository intentionally contains no credentials. Copy `.env.example` to `.env`
and replace placeholder values locally.
