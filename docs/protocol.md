# WebSocket Protocol

## Phase 3

The gateway exposes `/ws` for Yjs collaboration.

1. A client sends a text `document.join` message containing `documentId`.
2. The gateway validates the document through the REST API.
3. The gateway adds the socket to a server Y.Doc room.
4. The gateway sends Yjs sync step 1 as a binary WebSocket frame.
5. The client and gateway exchange Yjs sync step 2 and update frames.

## Reserved message categories

- `gateway.ready`: gateway capability and protocol confirmation
- `document.join`: authenticate and join a document room
- `document.update`: binary Yjs update
- `document.sync`: Yjs state-vector reconciliation
- `presence.update`: ephemeral cursor and selection state
- `presence.leave`: remove stale collaborator state

All unknown, oversized, malformed, or unauthorized messages must be rejected
without corrupting document state.

Binary frames use lib0 var-uint encoding. The first var-uint is `0` for the
Yjs sync category; the next var-uint is sync step 1, sync step 2, or update.
