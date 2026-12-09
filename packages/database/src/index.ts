import { randomUUID } from "node:crypto";
import type {
  CreateDocumentInput,
  DocumentRecord,
  DocumentSummary,
  UpdateDocumentInput,
} from "@mini-google-docs/shared";

export interface DocumentRepository {
  list(): Promise<DocumentSummary[]>;
  get(id: string): Promise<DocumentRecord | null>;
  create(input: CreateDocumentInput): Promise<DocumentRecord>;
  update(
    id: string,
    input: UpdateDocumentInput,
  ): Promise<DocumentRecord | null>;
  delete(id: string): Promise<boolean>;
}

export class MemoryDocumentRepository implements DocumentRepository {
  readonly documents = new Map<string, DocumentRecord>();
  readonly ownerId = "00000000-0000-4000-8000-000000000001";

  constructor(initial: DocumentRecord[] = []) {
    for (const document of initial) {
      this.documents.set(document.id, document);
    }
  }

  async list(): Promise<DocumentSummary[]> {
    return [...this.documents.values()]
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map((document) => ({
        id: document.id,
        title: document.title,
        ownerId: document.ownerId,
        createdAt: document.createdAt,
        updatedAt: document.updatedAt,
      }));
  }

  async get(id: string): Promise<DocumentRecord | null> {
    return this.documents.get(id) ?? null;
  }

  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const now = new Date().toISOString();
    const document: DocumentRecord = {
      id: randomUUID(),
      title: input.title,
      ownerId: this.ownerId,
      content: input.content ?? null,
      createdAt: now,
      updatedAt: now,
    };
    this.documents.set(document.id, document);
    return document;
  }

  async update(
    id: string,
    input: UpdateDocumentInput,
  ): Promise<DocumentRecord | null> {
    const current = this.documents.get(id);
    if (!current) return null;

    const updated: DocumentRecord = {
      ...current,
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined ? { content: input.content } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.documents.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.documents.delete(id);
  }
}

export { PostgresDocumentRepository } from "./postgres.js";
