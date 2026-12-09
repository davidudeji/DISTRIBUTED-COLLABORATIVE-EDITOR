# WebSocket Protocol

## Phase 0

The gateway currently exposes a health endpoint and a WebSocket connection
endpoint at `/ws`. It sends a `gateway.ready` message after connection.

Later collaboration phases will use an explicitly versioned binary and JSON
protocol with separate durable document updates and ephemeral presence.

## Reserved message categories

- `gateway.ready`: gateway capability and protocol confirmation
- `document.join`: authenticate and join a document room
- `document.update`: binary Yjs update
- `document.sync`: Yjs state-vector reconciliation
- `presence.update`: ephemeral cursor and selection state
- `presence.leave`: remove stale collaborator state

All unknown, oversized, malformed, or unauthorized messages must be rejected
without corrupting document state.
