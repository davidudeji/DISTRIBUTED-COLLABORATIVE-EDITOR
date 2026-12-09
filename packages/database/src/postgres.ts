import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import type {
  CreateDocumentInput,
  DocumentRecord,
  DocumentSummary,
  UpdateDocumentInput,
} from "@mini-google-docs/shared";
import type { DocumentRepository } from "./index.js";

interface DocumentRow {
  id: string;
  title: string;
  content: Record<string, unknown> | null;
  owner_id: string;
  created_at: Date;
  updated_at: Date;
}

function toRecord(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    ownerId: row.owner_id,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export class PostgresDocumentRepository implements DocumentRepository {
  constructor(
    readonly pool: Pool,
    private readonly ownerId = "00000000-0000-4000-8000-000000000001",
  ) {}

  async migrate(): Promise<void> {
    const migrationPath = fileURLToPath(
      new URL("../migrations/001_documents.sql", import.meta.url),
    );
    const migration = await readFile(migrationPath, "utf8");
    await this.pool.query(migration);
  }

  async list(): Promise<DocumentSummary[]> {
    const result = await this.pool.query<DocumentRow>(
      "SELECT id, title, owner_id, created_at, updated_at FROM documents ORDER BY updated_at DESC",
    );
    return result.rows.map((row) => {
      const record = toRecord(row);
      return {
        id: record.id,
        title: record.title,
        ownerId: record.ownerId,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      };
    });
  }

  async get(id: string): Promise<DocumentRecord | null> {
    const result = await this.pool.query<DocumentRow>(
      "SELECT id, title, content, owner_id, created_at, updated_at FROM documents WHERE id = $1",
      [id],
    );
    return result.rows[0] ? toRecord(result.rows[0]) : null;
  }

  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const result = await this.pool.query<DocumentRow>(
      `INSERT INTO documents (id, title, content, owner_id)
       VALUES (gen_random_uuid(), $1, $2, $3)
       RETURNING id, title, content, owner_id, created_at, updated_at`,
      [input.title, input.content ?? null, this.ownerId],
    );
    const row = result.rows[0];
    if (!row) throw new Error("Document insert returned no row");
    return toRecord(row);
  }

  async update(
    id: string,
    input: UpdateDocumentInput,
  ): Promise<DocumentRecord | null> {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (input.title !== undefined) {
      values.push(input.title);
      fields.push(`title = $${values.length}`);
    }
    if (input.content !== undefined) {
      values.push(input.content);
      fields.push(`content = $${values.length}`);
    }
    if (fields.length === 0) return this.get(id);

    values.push(id);
    const result = await this.pool.query<DocumentRow>(
      `UPDATE documents
       SET ${fields.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, title, content, owner_id, created_at, updated_at`,
      values,
    );
    return result.rows[0] ? toRecord(result.rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.pool.query(
      "DELETE FROM documents WHERE id = $1",
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  }
}
