What is implemented
Saving is implemented as a snapshot persistence system, not yet as continuous autosaving:

The document model includes JSON content: packages/shared/src/index.ts.
PostgreSQL stores content in a JSONB column and updates updated_at: 001_documents.sql.
The API accepts PATCH /api/documents/:id with optional title and content fields: app.ts.
It validates that content is a JSON object before saving: app.ts.
PostgreSQL performs the partial update only for the fields supplied: postgres.ts.
The in-memory repository implements the same behavior for development: index.ts.
The editor sends editor.getJSON() as content when the title is renamed or loses focus: App.tsx.
Saved JSON is loaded from the API and converted back into Yjs when reopening: App.tsx.

Why, from first principles
A document must have:

A document identity — the document ID.
Its current state — title plus rich-text JSON.
A write mechanism — the PATCH endpoint.
A read mechanism — GET /api/documents/:id.
Durable storage — PostgreSQL, with in-memory storage as a fallback.
The implementation separates live collaboration state from durable document state:

Yjs handles interactive editing and synchronizes updates through the gateway.
REST persistence stores a stable JSON snapshot in PostgreSQL.
JSON is used because the rich-text editor can serialize and restore it consistently.
PATCH is used instead of PUT because saving title and content is a partial update.

Important limitation
The current implementation is only partially autosaving:

Typing generates Yjs updates and shows Saving..., followed by Saved: App.tsx.
That status only means the update was sent to the collaboration gateway—it does not prove that it was written to PostgreSQL.
Gateway rooms are temporary and destroyed when the last socket disconnects: index.ts.
The gateway does not currently persist Yjs updates to the database.
A full durable save happens only through renameDocument(), when the title is changed or blurred.
Therefore, saving document content by clicking the title/using Enter is implemented, but true continuous autosave—debounced Yjs snapshot persistence into PostgreSQL—is still missing.
