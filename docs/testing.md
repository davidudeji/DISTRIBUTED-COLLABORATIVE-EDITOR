# Testing Strategy

## Phase 0

- Shared contract unit tests with Vitest
- Strict TypeScript checks for all workspaces
- Independent build verification for web, API, and gateway
- Service health verification

## Future phases

- Unit tests for CRDT operations and convergence
- WebSocket integration tests with duplicate, delayed, and out-of-order updates
- Redis multi-instance integration tests
- Browser offline/reconnection tests
- PostgreSQL persistence and snapshot recovery tests
- k6/custom-client load tests with reproducible metrics
