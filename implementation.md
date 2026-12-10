# SIWES Logbook Report

## Student Industrial Work Experience Scheme (SIWES)

**Project Title:** Notionary - Distributed Real-Time Collaborative Document Editor  
**Primary Technology:** TypeScript  
**Reporting Period:** Four Months  
**Project Repository:** `davidudeji/DISTRIBUTED-COLLABORATIVE-EDITOR`

---

## 1. Executive Summary

This report documents the research, design, implementation, testing, and engineering activities carried out during a four-month Student Industrial Work Experience Scheme (SIWES) period for the development of a distributed collaborative document editor.

The project, named **Notionary**, is inspired by Google Docs and is intended to support rich-text editing, real-time collaboration, live user presence, distributed gateway communication, durable document storage, offline editing, snapshot history, performance measurement, and production hardening.

The implementation used a monorepo architecture containing:

- A React and Vite web application.
- An Express REST API.
- A WebSocket collaboration gateway.
- A shared TypeScript package.
- A PostgreSQL document repository.
- An educational sequence CRDT laboratory.
- Docker resources for PostgreSQL and Redis.
- Vitest-based automated tests.

The repository evidence shows that the implemented project progressed through project foundation, the single-user editor, an educational CRDT, Yjs real-time collaboration, multiplayer presence, and Redis pub/sub scaling. At the end of the report period, Redis scaling support was available, while later specification areas such as IndexedDB offline synchronization, Yjs update persistence, snapshots, version history, load testing, monitoring, authentication, authorization, and security hardening remained planned work for subsequent implementation phases.

---

## 2. Organisation of Work

The work was organised as a TypeScript monorepo:

```text
collaborative editor/
|-- apps/
|   |-- web/       React, Vite, Tiptap, Yjs, and WebSocket client
|   |-- api/       Express REST document service
|   `-- gateway/   WebSocket gateway and Redis collaboration bridge
|-- packages/
|   |-- shared/    Shared API and document contracts
|   |-- database/  PostgreSQL and in-memory repositories
|   `-- crdt-lab/  Educational sequence CRDT implementation
|-- infrastructure/
|   `-- docker/    PostgreSQL and Redis services
|-- docs/
|   |-- architecture.md
|   |-- crdt.md
|   |-- database.md
|   |-- protocol.md
|   |-- testing.md
|   `-- decisions/
`-- project_spec.md
```

This separation allowed frontend, gateway, persistence, testing, and shared contracts to be developed independently while remaining in one build and validation process.

---

## 3. SIWES Objectives

The objectives of the industrial training period were to:

1. Understand the software development process for a distributed full-stack application.
2. Learn monorepo and TypeScript configuration.
3. Develop REST APIs and database-backed applications.
4. Understand concurrency and conflict-free replicated data types.
5. Implement real-time communication with WebSockets.
6. Understand WebSocket heartbeats and live presence.
7. Explore horizontal scaling using Redis pub/sub.
8. Perform unit and integration testing.
9. Produce technical documentation and architecture records.
10. Apply debugging, validation, build, and version-control practices.

---

## 4. Research and Technology Study

### 4.1 Distributed Systems Concepts

Research was undertaken into distributed state, strong and eventual consistency, operational transformation, CRDTs, Lamport timestamps, causal ordering, commutativity, idempotency, tombstones, state vectors, WebSocket transport, and pub/sub message distribution.

The system design concluded that production rich-text synchronization should use Yjs. Yjs is already designed for ProseMirror/Tiptap rich-text structures and provides state-vector synchronization and conflict resolution. The custom sequence CRDT was therefore separated from the production editor and retained only as an educational laboratory.

### 4.2 Technology Comparison

| Requirement | Technology | Reason |
|---|---|---|
| Frontend | React and Vite | Component-based interface and a fast development environment |
| Rich text | Tiptap and ProseMirror | Structured rich-text editing and formatting support |
| Collaborative state | Yjs | Mature CRDT implementation and offline-friendly state vectors |
| Real-time transport | Node.js `ws` | Lightweight WebSocket communication |
| REST API | Express | Straightforward document resource operations |
| Database | PostgreSQL | Durable metadata and JSON document content |
| Horizontal messaging | Redis pub/sub | Cross-instance update distribution |
| Local persistence | IndexedDB planned | Browser restart and offline recovery |
| Testing | Vitest | Unit and integration testing |

The architectural decision to use Yjs for production was recorded in `docs/decisions/001-yjs-for-production-crdt.md`.

---

# Month One: Research, Requirements, and Project Foundation

## Week 1: Project Requirements and Research

Initial work involved studying the project specification and identifying major engineering requirements:

- Multiple users should edit the same document.
- Rich-text updates must remain consistent under concurrency.
- Live collaborator information must be separate from durable document state.
- Redis must distribute updates across gateway instances.
- PostgreSQL must remain the durable source of truth.
- Browser state must survive refreshes and eventually survive network disruption.
- TypeScript contracts must be shared between frontend and backend.

The project was divided into phases so that foundational components were completed before distributed collaboration features.

## Week 2: Repository and Monorepo Setup

The repository structure was established with separate applications and shared packages. TypeScript project references and strict compiler settings were introduced. Shared package imports were configured so the web, API, gateway, and database code could reuse document contracts.

The project scripts support development, builds, strict type checking, tests, linting, and formatting.

## Week 3: Architecture and Development Environment

The system boundaries were documented:

```text
Browser
  |-- React / Tiptap / Yjs
  |-- REST API for documents
  `-- WebSocket gateway for collaboration

Gateway
  |-- Y.Doc rooms
  |-- Awareness presence
  `-- Redis for cross-instance distribution

API
  |-- Express HTTP routes
  `-- PostgreSQL or memory document repository
```

Docker resources were prepared for PostgreSQL and Redis. Environment variables were used for service ports and database URLs. No credentials or secrets were committed.

## Week 4: Foundational Validation

Initial health endpoints, TypeScript compilation, shared package builds, linting, Vitest configuration, and independent application startup were verified.

The Month One outcome was a working development baseline in which frontend and backend could be started independently and validated through strict compilation and automated tests.

---

# Month Two: Document Editor, Persistence, and Educational CRDT

## Week 1: Shared Types and Database Model

Shared document types were created for summaries, full records, create/update inputs, API errors, and health responses.

The initial `documents` table stores:

- UUID document identity.
- Document title.
- JSONB rich-text content.
- Owner identity.
- Creation timestamp.
- Update timestamp.

The database package implements both PostgreSQL and in-memory repositories. The in-memory implementation makes local development possible without weakening the repository interface.

## Week 2: REST API Development

The Express API implemented create, list, get, patch, and delete document endpoints.

Validation was added for empty titles and non-object JSON content. Missing documents return 404 responses, while malformed operations return structured API errors.

The API test suite verifies create, list, partial update, reopen, delete, invalid title, invalid content, and content-only update behavior.

## Week 3: React Editor and Document Dashboard

The web application includes:

- A document dashboard.
- Document search.
- Document creation.
- Document deletion.
- An editor page.
- A document title input.
- Bold, italic, list, blockquote, undo, and redo controls.
- Loading, saved, saving, and save-error states.
- Relative document update times.

Tiptap was integrated with its rich-text starter kit and placeholder extension.

## Week 4: Saving, Reopening, and the Educational CRDT

Document content is serialized with `editor.getJSON()` and sent through `PATCH /api/documents/:id`. Changes are debounced and flushed when the page becomes hidden or unloaded. Ctrl/Cmd+S is also supported.

Save requests are serialized through a shared promise to reduce race conditions. Ordinary typing sends content-only updates, while renaming can update both title and content. Switching documents flushes pending content before opening a new Y.Doc.

The `@mini-google-docs/crdt-lab` package implements Lamport clocks, replica identifiers, immutable character IDs, insert/delete operations, origin IDs, tombstones, and operation deduplication.

Automated tests cover concurrent insertions and deletions, duplicate operations, delayed delivery, deleted origins, repeated synchronization, replica convergence, and Yjs convergence.

This laboratory provided practical understanding of conflict resolution while keeping Yjs responsible for production rich text.

---

# Month Three: Real-Time Collaboration and Presence

## Week 1: Yjs Integration

Each opened document receives a `Y.Doc` containing a `default` XML fragment. Tiptap's Collaboration extension binds the rich-text editor to the shared document. `prosemirrorJSONToYXmlFragment` restores database content into Yjs on document open.

The collaboration client creates binary Yjs update frames and sends them through WebSocket. Incoming frames are processed by Yjs sync protocol helpers.

## Week 2: WebSocket Gateway

The gateway uses Node.js `ws` and:

- Validates join messages.
- Checks document existence through the REST API.
- Creates or reuses a server-side Y.Doc room.
- Tracks connected sockets.
- Exchanges Yjs sync step messages.
- Applies binary updates.
- Broadcasts updates to other room sockets.
- Rejects malformed and oversized messages.
- Removes awareness state on disconnect.
- Sends ping frames and terminates unresponsive sockets.

The gateway health endpoint reports gateway status and Redis status.

## Week 3: Reconnection and Connection Status

The frontend displays connecting, live, and offline states. It reconnects after socket closure and uses Yjs synchronization for missed updates.

The protocol uses text `document.join` messages and binary categories:

- Category `0` for Yjs sync and updates.
- Category `1` for Yjs awareness updates.

## Week 4: Multiplayer Presence

User presence uses Yjs Awareness. Each browser receives a unique participant identity containing a user identifier, display name, colour, cursor state, and optional cursor or selection information.

The Tiptap collaboration caret extension displays remote names and selections. Awareness updates remain separate from durable document updates.

The gateway removes awareness state when a socket leaves. Heartbeats detect stale connections and reduce stale collaborator state.

---

# Month Four: Redis Scaling, Validation, and Reporting

## Week 1: Redis Pub/Sub Research and Configuration

Redis was introduced for gateway instances running on separate servers. Docker configuration exposes Redis on port `6379`.

The gateway uses separate publisher and subscriber Redis connections:

- The publisher sends updates.
- The subscriber receives updates.
- Redis availability does not become the source of truth.

## Week 2: Cross-Instance Collaboration

The gateway implementation includes:

- Document channels named `document:<documentId>:updates`.
- Base64 binary update envelopes.
- Instance identifiers to prevent echoing messages to their origin.
- Separate sync and awareness categories.
- Subscription when the first local client joins.
- Unsubscription when the final local client disconnects.
- Local broadcast after receiving a remote Redis update.
- Error logging for Redis outages.

Yjs applies remote updates to the server room, while state-vector synchronization allows clients to recover missed updates after reconnecting.

## Week 3: Testing and Quality Assurance

Automated tests cover shared contracts, database repositories, document API behaviour, the educational CRDT, Yjs convergence, and Redis envelope handling.

Validation activities included:

- Strict workspace type checks.
- Full monorepo builds.
- Prettier formatting checks.
- ESLint configuration.
- REST create/list/update/reopen/delete tests.
- Invalid request tests.
- CRDT convergence tests.
- Yjs replica convergence tests.
- Redis binary envelope and channel tests.
- Health endpoint and startup checks.

At the implementation stage, 17 automated tests passed across 5 test files.

## Week 4: Documentation and Report Preparation

Technical documentation was reviewed:

- `README.md` documents setup and service endpoints.
- `docs/architecture.md` documents service boundaries.
- `docs/crdt.md` explains CRDT behaviour.
- `docs/database.md` documents durability boundaries.
- `docs/protocol.md` documents WebSocket categories.
- `docs/testing.md` defines testing directions.
- `docs/decisions/001-yjs-for-production-crdt.md` records the Yjs decision.
- `project_spec.md` contains the complete roadmap.

The implementation report was prepared from repository source, commit history, tests, build scripts, and architecture documentation.

---

# 5. Detailed Weekly Logbook Record

| Period | Major Activity | Method Used | Result / Learning |
|---|---|---|---|
| Month 1, Week 1 | Requirements research | Project specification review and distributed-system study | Defined scope and a phased plan |
| Month 1, Week 2 | Repository setup | npm workspaces and TypeScript configuration | Established independent applications and packages |
| Month 1, Week 3 | Architecture design | Service boundaries and Docker planning | Separated HTTP, WebSocket, Redis, database, and contracts |
| Month 1, Week 4 | Foundation validation | Health checks, type checks, and startup | Confirmed independent service startup |
| Month 2, Week 1 | Document data model | PostgreSQL migration and shared interfaces | Created JSONB document storage |
| Month 2, Week 2 | REST implementation | Express routes and repository abstraction | Added validated document CRUD |
| Month 2, Week 3 | Dashboard and editor | React, Tiptap, and toolbar components | Built creation, editing, formatting, search, and deletion |
| Month 2, Week 4 | Save and reopen | Debounced PATCH requests and Yjs restoration | Enabled refresh persistence and partial updates |
| Month 2, Week 4 | CRDT laboratory | Sequence replica implementation and tests | Learned clocks, tombstones, deduplication, and convergence |
| Month 3, Week 1 | Yjs integration | Tiptap Collaboration and Y.Doc bindings | Enabled rich-text state synchronization |
| Month 3, Week 2 | Gateway implementation | `ws`, Yjs protocol, room state, validation | Added rooms and binary update handling |
| Month 3, Week 3 | Reconnection | WebSocket reconnection and Yjs sync | Added connection status and reconciliation |
| Month 3, Week 4 | Presence | Yjs Awareness and Tiptap carets | Added active collaborators and stale-state cleanup |
| Month 4, Week 1 | Redis setup | Docker Redis and `ioredis` | Prepared cross-instance communication |
| Month 4, Week 2 | Pub/sub integration | Channels and binary envelopes | Propagated Yjs and presence updates across gateways |
| Month 4, Week 3 | Testing | Vitest, type checks, builds, and formatting | Improved confidence in CRUD, CRDT, Yjs, and Redis |
| Month 4, Week 4 | Reporting | Source, commit, and documentation review | Prepared this SIWES logbook |

---

# 6. Challenges and Solutions

## 6.1 TypeScript Integration Across Packages

**Challenge:** Browser, API, database, and gateway code used shared types with strict compiler settings.

**Solution:** Shared contracts were placed in `@mini-google-docs/shared`; package builds and strict workspace type checks were used before broader builds.

## 6.2 Rich-Text Persistence

**Challenge:** Yjs collaboration state and database JSON snapshots use different representations.

**Solution:** Tiptap JSON is used for REST persistence. Yjs XML fragments are used for live collaboration, and database content is converted back into Yjs when a document opens.

## 6.3 Concurrent Save Requests

**Challenge:** Fast typing could create overlapping HTTP save requests.

**Solution:** Saves are debounced and serialized, pending saves are flushed on page hide or document switch, and save status is only updated for the active document.

## 6.4 Redis Cross-Instance Delivery

**Challenge:** Redis pub/sub is not durable and updates can arrive out of order or after reconnection.

**Solution:** Redis is transport only. Yjs state-vector synchronization handles missed updates, and duplicate Yjs updates are safely ignored.

## 6.5 Stale Presence

**Challenge:** Browser closure or network failure can leave stale collaborator state.

**Solution:** Awareness removal occurs on socket close, gateway heartbeats detect unresponsive clients, and presence is excluded from database persistence.

---

# 7. Testing and Verification

The test suite covers shared contracts, memory repositories, REST API CRUD, invalid requests, CRDT insertion/deletion, duplicate operations, delayed operation delivery, Yjs convergence, and Redis binary envelopes.

Verification commands:

```bash
npm run typecheck
npm run test
npm run build
npm run lint
npm run format:check
```

At the recorded implementation stage, 17 automated tests passed across 5 test files, and the full workspace build completed successfully.

---

# 8. Implementation Status

Implemented:

- Project foundation and monorepo structure.
- Shared TypeScript contracts.
- React and Vite application.
- Express REST API.
- PostgreSQL repository with migration.
- In-memory repository fallback.
- Rich-text dashboard and editor.
- Create, rename, reopen, autosave, and delete flows.
- Educational sequence CRDT.
- Yjs rich-text collaboration.
- WebSocket document rooms.
- Connection status and reconnection.
- Collaborator presence and caret indicators.
- Redis pub/sub scaling support.
- Automated tests and documentation.

Not yet implemented as completed features:

- IndexedDB and offline browser recovery.
- Durable Yjs update persistence.
- PostgreSQL snapshots and version history.
- Persistence acknowledgement workers.
- k6 or custom-client load testing.
- Prometheus and Grafana monitoring.
- OpenTelemetry tracing.
- Authentication and authorization.
- Rate limiting and security hardening.
- Multi-device offline convergence tests.

---

# 9. Learning Outcomes

1. **Full-stack development:** Connected React, Express, WebSocket, PostgreSQL, and Redis components.
2. **TypeScript engineering:** Used strict types and shared package contracts.
3. **Distributed systems:** Distinguished Yjs state, Redis transport, and database persistence.
4. **Conflict resolution:** Learned Lamport clocks, tombstones, deduplication, deterministic ordering, and CRDT convergence.
5. **WebSocket communication:** Implemented binary updates, join validation, heartbeats, and room cleanup.
6. **Presence:** Used Yjs Awareness for ephemeral cursor and selection state.
7. **Database engineering:** Implemented CRUD and JSONB persistence through a repository abstraction.
8. **Testing:** Used Vitest and repeatable build/typecheck commands.
9. **Documentation:** Produced architecture, protocol, database, CRDT, testing, and ADR records.
10. **Professional practice:** Used Git, package scripts, environment variables, formatting, and validation.

---

# 10. Conclusion

The four-month SIWES period provided practical experience in building a distributed collaborative application. The project progressed from requirements research and repository setup to document editing, REST persistence, CRDT study, Yjs collaboration, presence synchronization, and Redis pub/sub scaling.

The key engineering lesson is that real-time collaboration, durable persistence, ephemeral presence, and cross-instance messaging are separate concerns. Yjs manages collaborative rich-text state, WebSockets deliver real-time updates, Redis distributes updates between gateway instances, PostgreSQL provides durable document snapshots, and Awareness manages temporary presence.

Before production deployment, the project should complete authentication, offline IndexedDB synchronization, update persistence, version history, load testing, observability, security hardening, and reliability testing.

---

# 11. Recommendations

1. Complete authentication and document membership before exposing the gateway publicly.
2. Persist Yjs updates independently of REST content snapshots.
3. Add IndexedDB persistence before offline editing is claimed.
4. Use Yjs state-vector recovery for Redis and network disruptions.
5. Add integration tests that run two gateway instances with Redis.
6. Implement snapshot and version-history workers after update persistence is stable.
7. Establish load-test baselines for 1,000 simulated WebSocket clients.
8. Add Prometheus metrics and OpenTelemetry traces.
9. Avoid exposing PostgreSQL or Redis ports outside controlled environments.
10. Continue recording architecture decisions as the system grows.

---

# 12. References

- Project specification: `project_spec.md`
- Architecture: `docs/architecture.md`
- Protocol: `docs/protocol.md`
- CRDT study: `docs/crdt.md`
- Database design: `docs/database.md`
- Testing strategy: `docs/testing.md`
- Yjs production CRDT decision: `docs/decisions/001-yjs-for-production-crdt.md`
- Yjs, Tiptap, ProseMirror, Express, PostgreSQL, Redis, `ws`, and Vitest official documentation