# Project Specification: Real-Time Collaborative Document Editor

**Project:** Mini Google Docs  
**Type:** Full-stack, real-time collaborative application  
**Architecture:** Distributed, event-driven, offline-first  
**Primary Language:** TypeScript

---

## 1. Project Overview

Build a real-time collaborative document editor inspired by Google Docs, allowing multiple users to edit the same document simultaneously while maintaining consistency across connected devices and distributed server instances.

The application should demonstrate practical understanding of distributed systems, concurrent editing, conflict resolution, real-time communication, persistence, offline synchronization, and performance engineering.

This is not simply a CRUD application. It is an engineering project designed to explore how distributed applications maintain a consistent shared state despite concurrency, network failures, and independent user activity.

### Core objectives

1. Support simultaneous editing by multiple users.
2. Synchronize document changes in real time.
3. Display live collaborator presence and cursor positions.
4. Support offline editing and automatic synchronization after reconnection.
5. Persist document updates and maintain version history.
6. Scale across multiple Node.js server instances.
7. Handle duplicate, delayed, and out-of-order updates safely.
8. Measure and optimize system performance under load.

### Target engineering outcome

Demonstrate a system capable of supporting 1,000+ simulated WebSocket clients under a clearly defined workload.

Target benchmark: p95 synchronization latency below 40ms under the selected test conditions. This is a performance objective, not a guaranteed result.

---

## 2. Technology Stack

| Layer           | Technology                  | Responsibility                      |
| --------------- | --------------------------- | ----------------------------------- |
| Frontend        | React + TypeScript          | User interface                      |
| Editor          | Tiptap / ProseMirror        | Rich-text editing                   |
| Synchronization | Yjs                         | CRDT-based collaboration            |
| Transport       | WebSockets (`ws`)           | Real-time communication             |
| Backend         | Node.js                     | Application and gateway services    |
| Messaging       | Redis Pub/Sub               | Cross-instance message distribution |
| Database        | PostgreSQL                  | Durable storage                     |
| Offline storage | IndexedDB                   | Local document persistence          |
| Testing         | Vitest                      | Unit and integration tests          |
| Load testing    | k6 / custom Node.js clients | Concurrent client simulation        |
| Monitoring      | Prometheus / Grafana        | Performance metrics                 |
| Observability   | OpenTelemetry               | Distributed tracing                 |

**Important architectural decision:** Use Yjs for production document synchronization, but independently implement a small educational sequence CRDT during the learning phase. This provides an opportunity to understand conflict resolution without relying on an unproven custom algorithm for the production editor.

---

# 3. Development Phases

## Phase 0: Project Foundation and Architecture

**Objective:** Establish the project structure, development environment, and architectural boundaries before implementing application features.

### Tasks

- Initialize the GitHub repository.
- Configure TypeScript across frontend and backend.
- Set up the React application.
- Set up the Node.js backend.
- Configure environment variables.
- Configure linting and formatting.
- Establish shared TypeScript types.
- Document the application architecture.
- Configure local development scripts.

### Suggested repository structure

```text
collaborative-editor/
│
├── apps/
│   ├── web/                 # React frontend
│   ├── api/                 # REST API
│   └── gateway/             # WebSocket gateway
│
├── packages/
│   ├── shared/              # Shared TypeScript types
│   ├── protocol/            # Communication protocol
│   ├── crdt-lab/            # Educational CRDT implementation
│   └── database/            # Database schema and queries
│
├── workers/
│   ├── persistence/          # Update persistence worker
│   └── snapshots/           # Snapshot generation
│
├── benchmarks/
│   └── websocket/            # Load-testing clients
│
├── infrastructure/
│   ├── docker/
│   └── redis/
│
├── docs/
│   ├── architecture.md
│   ├── protocol.md
│   └── decisions/
│
└── README.md
```

### Deliverables

- Working frontend and backend development environments.
- Shared TypeScript configuration.
- Initial architecture documentation.
- Environment configuration example.
- Successful GitHub repository setup.

### Acceptance criteria

- Frontend starts independently.
- Backend starts independently.
- TypeScript compilation succeeds.
- Shared types can be imported by frontend and backend.
- No secrets are committed to GitHub.

---

## Phase 1: Single-User Document Editor

**Objective:** Build the basic document editing experience before introducing collaboration.

### Features

1. Create a new document.
2. Edit document content.
3. Rename documents.
4. Display a document list.
5. Save document content.
6. Reopen previously saved documents.
7. Support basic rich-text formatting.

### Frontend

Implement:

- Document dashboard.
- Document editor page.
- Formatting toolbar.
- Document title editor.
- Save status indicator.
- Loading and error states.

### Backend

Implement REST endpoints:

```http
POST   /api/documents
GET    /api/documents
GET    /api/documents/:id
PATCH  /api/documents/:id
DELETE /api/documents/:id
```

### Database

Create an initial documents table:

```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    content JSONB,
    owner_id UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Acceptance criteria

- Users can create and edit documents.
- Changes survive browser refreshes.
- Documents can be reopened.
- Invalid requests return appropriate errors.
- Database operations are tested.

**Do not introduce WebSockets or Redis yet.** Establish a reliable editing and persistence foundation first.

---

## Phase 2: Understanding and Implementing CRDT Fundamentals

**Objective:** Understand how independent users can modify shared data without destroying each other's changes.

This phase is essential because conflict resolution is the central problem the application is designed to solve.

### Learning objectives

Study:

- Concurrency.
- Distributed state.
- Strong vs eventual consistency.
- Operational Transformation (OT).
- Conflict-free Replicated Data Types (CRDTs).
- Sequence CRDTs.
- Logical clocks.
- Lamport timestamps.
- Causal ordering.
- Commutativity.
- Idempotency.
- Tombstones.

### Implementation tasks

Build an educational sequence CRDT in TypeScript.

The implementation should support:

1. Creating independent replicas.
2. Inserting characters.
3. Deleting characters.
4. Generating operations.
5. Exchanging operations between replicas.
6. Merging concurrent changes.
7. Handling duplicate operations.
8. Handling delayed and out-of-order delivery.

### Example experiment

Two independent replicas begin with:

```text
Hello
```

Alice inserts `A` while Bob inserts `B` at the same logical position.

After exchanging their operations, both replicas must converge to the same result.

The exact resulting character order must follow the deterministic ordering rules defined by the algorithm.

### Tests

- Concurrent insertions.
- Concurrent deletions.
- Duplicate operations.
- Delayed operations.
- Out-of-order operations.
- Repeated synchronization.
- Replica convergence.

### Acceptance criteria

- Independent replicas eventually converge.
- Applying the same operation twice does not corrupt the state.
- Operation ordering rules are deterministic.
- Automated tests demonstrate convergence.

### Important distinction

The educational CRDT is a learning implementation. Use Yjs for the actual rich-text editor rather than attempting to create a production-ready rich-text CRDT from scratch.

---

## Phase 3: Real-Time Collaboration with WebSockets and Yjs

**Objective:** Enable multiple users to edit the same document simultaneously.

### Features

- Multiple users can join one document.
- Changes appear on other connected clients.
- Document updates are synchronized through Yjs.
- Users can leave and rejoin documents.
- Connection status is displayed.
- Server validates document access.

### Frontend tasks

- Integrate Tiptap with Yjs.
- Create a shared Y.Doc for each document session.
- Configure Yjs collaboration bindings.
- Establish WebSocket connections.
- Apply incoming remote updates.
- Display connection status.
- Prevent local/remote update echo loops.

### Backend tasks

Build a WebSocket gateway using Node.js and `ws`.

Implement:

- WebSocket connection management.
- Authentication.
- Document room management.
- User membership validation.
- Incoming message validation.
- Binary update handling.
- Message broadcasting.
- Disconnect handling.
- Ping/pong heartbeats.

### Conceptual communication flow

```text
Alice's Browser
      |
      | Local document update
      v
    Yjs
      |
      | Binary WebSocket message
      v
 Node.js Gateway
      |
      | Validate and distribute
      v
 Document Room
      |
      +-------------------+
      |                   |
      v                   v
 Bob's Browser       Carol's Browser
      |                   |
      v                   v
   Y.applyUpdate       Y.applyUpdate
```

### Acceptance criteria

- Two users can edit one document simultaneously.
- Both clients converge to the same document state.
- Concurrent insertions and deletions do not corrupt the document.
- Disconnected clients can reconnect.
- Unauthorized users cannot join private documents.
- WebSocket connections are cleaned up correctly.

---

## Phase 4: Multiplayer Presence and Cursor Synchronization

**Objective:** Make collaboration visible by displaying active users and their cursor positions.

### Features

- Display active collaborators.
- Display collaborator names and avatars.
- Show live cursor positions.
- Show collaborator selections.
- Update presence when users join or leave.
- Remove stale presence after disconnection.

### Implementation

Use Yjs Awareness for ephemeral collaboration state.

Presence information should include:

```ts
interface UserPresence {
  userId: string;
  name: string;
  color: string;
  cursor?: unknown;
}
```

Use the editor's relative-position mechanism for cursor synchronization rather than relying on absolute character offsets.

### Engineering requirements

- Throttle cursor updates.
- Avoid persisting cursor movements.
- Implement heartbeat or expiration handling.
- Handle abrupt browser closure.
- Separate presence messages from durable document updates.

### Acceptance criteria

- Users can see other active collaborators.
- Cursor positions update in real time.
- Presence disappears when a user disconnects or expires.
- Cursor updates do not generate unnecessary database writes.

---

## Phase 5: Horizontal Scaling with Redis Pub/Sub

**Objective:** Allow collaboration to continue when users are connected to different Node.js server instances.

### Problem

A single Node.js process can manage local WebSocket connections, but users may connect to different server instances.

For example:

```text
Alice                 Bob
  |                    |
  v                    v
Node Server A       Node Server B
  |                    |
  +-------- Redis -----+
          Pub/Sub
```

Without cross-instance communication, Alice's server may never receive updates generated by Bob.

### Implementation tasks

- Introduce Redis.
- Configure separate publisher and subscriber connections.
- Create document-specific channels.
- Publish document updates across instances.
- Subscribe to active document channels.
- Broadcast received updates to local clients.
- Prevent messages from being echoed back to their originating instance.
- Manage subscriptions when rooms become active or inactive.

### Example channel

```text
document:{documentId}:updates
```

### Reliability requirements

Redis Pub/Sub is not durable. Disconnected subscribers can miss published messages.

Therefore:

- Do not treat Redis as the source of truth.
- Implement reconnection recovery.
- Use Yjs state-vector synchronization to reconcile replicas.
- Persist document updates independently.
- Handle Redis outages without silently corrupting the document.

### Acceptance criteria

- Users connected to different Node.js instances can collaborate.
- Updates propagate across instances.
- Duplicate updates do not corrupt document state.
- Redis disconnection and reconnection are tested.
- Clients can recover missed updates through state reconciliation.

---

## Phase 6: Offline-First Editing and Automatic Reconciliation

**Objective:** Allow users to continue editing documents without an internet connection.

### Features

- Open previously synchronized documents offline.
- Continue editing without network connectivity.
- Store local changes.
- Detect reconnection.
- Synchronize missed changes.
- Reconcile concurrent offline edits.
- Restore local document state after browser restart.

### Technology

- IndexedDB.
- `y-indexeddb`.
- Yjs state vectors.
- WebSocket reconnection logic.

### Implementation tasks

1. Persist Yjs document state locally.
2. Restore the document when the application opens.
3. Wait for IndexedDB synchronization before treating local state as ready.
4. Detect online/offline transitions.
5. Reconnect to the WebSocket server.
6. Exchange document state vectors.
7. Apply missing updates.
8. Verify convergence across devices.

### Important scenarios to test

- Alice goes offline and continues editing.
- Bob remains online and edits the same document.
- Alice reconnects.
- Both clients synchronize.
- Both replicas converge.

Also test:

- Browser crashes during offline editing.
- Network disconnects during synchronization.
- Multiple devices editing offline.
- Authentication expiration.
- IndexedDB storage failure or quota exhaustion.

### Acceptance criteria

- Offline edits survive browser restarts.
- Reconnection does not overwrite independent changes.
- Concurrent offline edits converge.
- Failed synchronization can be retried.
- Local storage failures are handled gracefully.

---

## Phase 7: PostgreSQL Persistence, Snapshots, and Version History

**Objective:** Introduce durable document storage and recoverable document history.

Yjs synchronization handles collaboration, but the application still needs durable storage independent of connected clients and Redis.

### Database tables

**Documents**

```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Document updates**

```sql
CREATE TABLE document_updates (
    id BIGSERIAL PRIMARY KEY,
    document_id UUID NOT NULL,
    sequence BIGINT NOT NULL,
    update_data BYTEA NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(document_id, sequence)
);
```

**Document snapshots**

```sql
CREATE TABLE document_snapshots (
    id UUID PRIMARY KEY,
    document_id UUID NOT NULL,
    sequence BIGINT NOT NULL,
    state_data BYTEA NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Document versions**

```sql
CREATE TABLE document_versions (
    id UUID PRIMARY KEY,
    document_id UUID NOT NULL,
    snapshot_id UUID NOT NULL,
    created_by UUID NOT NULL,
    label TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Implementation tasks

- Persist binary Yjs updates.
- Implement ordered per-document persistence.
- Generate periodic snapshots.
- Restore document state from a snapshot and subsequent updates.
- Create named versions.
- Display document history.
- Restore an earlier version as a new version.
- Implement retention policies.

### Durability considerations

Define when an update is considered acknowledged and durable.

Broadcasting an update before persisting it can create a data-loss window if the server crashes.

Persisting before acknowledging improves durability but may increase latency.

Document this trade-off and select an explicit durability contract.

Snapshots must represent a consistent state at a known update sequence. Serialize persistence per document or use another method that guarantees a consistent snapshot boundary.

### Acceptance criteria

- Documents survive server restarts.
- A document can be reconstructed from its snapshot and subsequent updates.
- Version history can be displayed.
- Previous versions can be restored without destroying the audit trail.
- Duplicate persistence attempts are safely handled.

---

## Phase 8: Performance Engineering and Load Testing

**Objective:** Measure the system's ability to handle concurrent users and identify bottlenecks.

Do not assume that a working application can handle 1,000 simultaneous clients. Validate this experimentally.

### Target

Simulate 1,000+ WebSocket clients under documented workloads.

### Test scenarios

| Scenario             | Clients | Documents |
| -------------------- | ------: | --------: |
| Small collaboration  |      10 |         1 |
| Medium collaboration |     100 |        10 |
| Large collaboration  |     500 |        50 |
| Stress test          |  1,000+ |   Varying |
| Hot document         |   1,000 |         1 |

### Metrics

- Active WebSocket connections.
- Update throughput.
- End-to-end synchronization latency.
- p50 latency.
- p95 latency.
- p99 latency.
- Redis publish/subscribe latency.
- Database write latency.
- CPU usage.
- Memory consumption.
- Event-loop delay.
- Dropped or failed updates.
- Reconnection recovery time.

### Performance target

Aim for:

- p95 synchronization latency below 40ms under the chosen benchmark workload.
- Stable WebSocket connections.
- No document divergence after synchronization.
- Predictable memory usage.
- Recoverable network and Redis failures.

These targets must be reported alongside the hardware, network, client distribution, update rate, and test duration.

### Tools

- k6.
- Custom Node.js WebSocket clients.
- Prometheus.
- Grafana.
- OpenTelemetry.
- Node.js performance hooks.

### Optimization opportunities

- Binary update transmission.
- Efficient room management.
- Redis message fan-out optimization.
- Database write batching.
- WebSocket backpressure management.
- Cursor update throttling.
- Efficient snapshot scheduling.
- Horizontal scaling.

### Acceptance criteria

- Load tests are reproducible.
- Benchmark results include p50, p95, and p99.
- Bottlenecks are identified using measurements.
- Failure and recovery scenarios are tested.
- Performance improvements are supported by before-and-after results.

---

## Phase 9: Security, Reliability, and Production Hardening

**Objective:** Prepare the application for realistic production usage.

### Security

- Authentication and authorization.
- Document-level permissions.
- Input validation.
- WebSocket origin validation.
- Message-size limits.
- Rate limiting.
- Connection limits.
- Protection against unauthorized document access.
- Secure environment configuration.
- Audit logging.

### Reliability

- Automatic reconnection with exponential backoff and jitter.
- Graceful server shutdown.
- Redis failure handling.
- Database connection recovery.
- Slow-client detection.
- WebSocket backpressure management.
- Idempotent persistence.
- Structured logging.
- Health checks.

### Monitoring

Monitor:

- WebSocket connection count.
- Active document rooms.
- Update ingestion rate.
- Redis errors.
- Database persistence failures.
- Event-loop delay.
- Memory and CPU.
- Synchronization latency.
- Reconnection frequency.

### Acceptance criteria

- Unauthorized access is blocked.
- Failed dependencies do not silently corrupt document state.
- Slow clients do not exhaust server memory.
- Graceful shutdown preserves the configured durability guarantees.
- Operational metrics and logs are available.

---

# 4. Cross-Phase Engineering Rules

These requirements apply throughout development.

### Rule 1: Test before progressing

Every phase must have automated tests and documented acceptance criteria.

Do not introduce Redis before single-server collaboration works reliably.

Do not introduce offline synchronization before online synchronization is correct.

### Rule 2: Keep document updates and presence separate

Document updates represent durable shared state.

Presence represents temporary information such as cursor positions and active users.

They must not share the same persistence strategy.

### Rule 3: Treat Redis as transport, not storage

Redis Pub/Sub distributes messages. PostgreSQL provides durable storage.

Never assume that publishing a message guarantees delivery to every subscriber.

### Rule 4: Design for failures

Test:

- Duplicate messages.
- Delayed messages.
- Out-of-order messages.
- Network interruptions.
- Redis outages.
- Database outages.
- Browser crashes.
- Server restarts.

### Rule 5: Measure before optimizing

Do not claim that the application supports 1,000 users until a reproducible benchmark demonstrates it.

### Rule 6: Document architectural decisions

Maintain Architecture Decision Records (ADRs) for major decisions.

Examples:

- Why Yjs instead of a custom production CRDT?
- Why WebSockets instead of polling?
- Why Redis Pub/Sub instead of Redis Streams?
- Why PostgreSQL for durable persistence?
- Why separate presence from document updates?

---

# 5. Required Documentation

Maintain the following documents in the repository:

| File                    | Purpose                          |
| ----------------------- | -------------------------------- |
| README.md               | Project overview and setup       |
| docs/architecture.md    | System architecture              |
| docs/protocol.md        | WebSocket message protocol       |
| docs/database.md        | Database design                  |
| docs/crdt.md            | CRDT learning and implementation |
| docs/synchronization.md | Synchronization and recovery     |
| docs/testing.md         | Testing strategy                 |
| docs/benchmarking.md    | Performance results              |
| docs/security.md        | Security decisions               |
| docs/decisions/         | Architecture Decision Records    |

---

# 6. Definition of Done

The project is considered complete when:

- [ ] Multiple users can edit one document simultaneously.
- [ ] Document changes synchronize in real time.
- [ ] Concurrent edits converge without data corruption.
- [ ] Collaborators can see live cursors and presence.
- [ ] Multiple Node.js instances can collaborate through Redis.
- [ ] Users can edit documents offline.
- [ ] Offline changes synchronize after reconnection.
- [ ] Documents survive server restarts.
- [ ] Snapshots and version history work.
- [ ] Failure and recovery scenarios are tested.
- [ ] 1,000+ simulated clients have been benchmarked under documented conditions.
- [ ] Performance metrics and architecture decisions are documented.
- [ ] The application has authentication, authorization, and production safeguards.

---

# 7. Instructions for AI Coding Agents

Build this project incrementally. Do not attempt to implement all phases in one operation.

For every phase:

1. Inspect the existing repository before making changes.
2. Explain the architectural decisions and their trade-offs.
3. Identify the files that need to be created or modified.
4. Implement only the current phase.
5. Write automated tests.
6. Run the tests and TypeScript checks.
7. Fix all errors introduced by the implementation.
8. Update the relevant documentation.
9. Summarize what was implemented.
10. Explain the important concepts learned.
11. Confirm whether the acceptance criteria have been met.
12. Wait for approval before starting the next phase.

### Code quality requirements

- Use strict TypeScript.
- Avoid `any` unless explicitly justified.
- Use clear separation of concerns.
- Keep frontend, API, WebSocket gateway, persistence, and protocol responsibilities distinct.
- Avoid unnecessary abstractions.
- Use environment variables for configuration.
- Handle errors explicitly.
- Write meaningful tests.
- Do not leave placeholder implementations for critical functionality.
- Do not claim a feature is complete unless it has been tested.

### Learning requirements

For every significant implementation, explain:

- What problem does this solve?
- Why is this approach appropriate?
- How does it work internally?
- What alternatives exist?
- What are the trade-offs?
- What can go wrong?
- How would this design change at 10,000 or 100,000 concurrent connections?

**Start with Phase 0 only. Do not begin Phase 1 until Phase 0 has been implemented, tested, documented, and approved.**
