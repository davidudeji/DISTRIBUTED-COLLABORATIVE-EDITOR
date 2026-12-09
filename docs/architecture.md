# Architecture

## Phase 0 boundaries

The system is split into independently deployable or runnable processes:

```text
Browser
  |
  +--> React / Vite frontend
  |      |
  |      +--> REST API
  |
  +--> WebSocket gateway
           |
           +--> Redis Pub/Sub (later phase)
           +--> PostgreSQL persistence (later phase)
```

## Services

- **Web**: React UI and future Tiptap/Yjs collaboration client.
- **API**: REST resources, authentication, authorization, and document metadata.
- **Gateway**: WebSocket connections, Yjs transport, rooms, and presence.
- **Shared**: Strict contracts used across frontend and backend.

## Current durability contract

Phase 0 has no document storage. There is intentionally no persistence claim.
From Phase 7 onward, document updates will be acknowledged only after durable
PostgreSQL writes. This trade-off favors correctness over lower write latency.

## Scaling direction

Redis Pub/Sub will distribute WebSocket updates across gateway instances.
PostgreSQL remains the source of truth for durable data. Yjs state-vector
exchange is the recovery mechanism for missed or delayed transport messages.
