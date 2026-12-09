# Educational Sequence CRDT

The `@mini-google-docs/crdt-lab` package contains a learning implementation
of a replicated character sequence.

## Identifiers

Each character has an immutable identifier combining a replica id and Lamport
clock: `replicaId:lamport`. Insert operations also record the preceding
character identifier, called `originId`.

## Conflict resolution

Concurrent insertions at the same origin are stored as sibling nodes. The
ordering rule is:

1. Higher Lamport timestamp first.
2. Lower replica id first.
3. Character identifier as a final stable tie-breaker.

Deleted character ids enter a tombstone set. Tombstones are excluded from text,
but they remain in the structure so descendants of deleted characters are not
lost.

## Delivery guarantees

Operations are idempotent because the replica tracks applied `operationId`
values. An operation may arrive before or after other causally related
operations. The structure and tombstone set determine the final result.

## Limitations

This implementation is for education only. It does not provide rich-text
marks, block structure, efficient compaction, memory-safe tombstone retention,
or a production binary protocol. The real editor will use Yjs.
