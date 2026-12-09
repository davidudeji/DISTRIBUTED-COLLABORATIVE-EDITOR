# Database Design

PostgreSQL is reserved for durable document state and version history.
The initial production schema will include documents, ordered document updates,
snapshots, and named document versions.

Redis will be used as message transport only. Redis data must never be treated
as the source of truth for document contents or history.
