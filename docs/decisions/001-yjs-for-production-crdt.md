# ADR 001: Use Yjs for Production Collaboration

## Status

Accepted for a future implementation phase.

## Decision

Use Yjs and Tiptap for rich-text collaboration in production. Implement a small
sequence CRDT separately only as an educational laboratory.

## Rationale

Yjs provides mature rich-text integration, state-vector synchronization,
tombstones, and offline persistence. A production custom CRDT would duplicate
complex operational and persistence work with a high risk of document corruption.

## Consequences

- Educational CRDT behavior remains separate from document storage.
- Yjs updates become the production synchronization unit.
- State-vector reconciliation handles missed updates and reconnects.
