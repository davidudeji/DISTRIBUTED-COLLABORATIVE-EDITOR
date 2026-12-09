import "dotenv/config";
import { Pool } from "pg";
import {
  MemoryDocumentRepository,
  PostgresDocumentRepository,
  type DocumentRepository,
} from "@mini-google-docs/database";
import { createApp } from "./app.js";

const port = Number(process.env.API_PORT ?? 3001);
const databaseUrl = process.env.DATABASE_URL;

async function initialize(): Promise<{
  app: ReturnType<typeof createApp>;
  storage: "postgresql" | "memory";
  pool: Pool | null;
}> {
  if (!databaseUrl) {
    console.warn(
      "[api] DATABASE_URL is not configured; using in-memory document storage",
    );
    return {
      app: createApp(new MemoryDocumentRepository(), "memory"),
      storage: "memory",
      pool: null,
    };
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    max: 10,
  });
  const repository: DocumentRepository = new PostgresDocumentRepository(pool);

  try {
    await (repository as PostgresDocumentRepository).migrate();
    await pool.query("SELECT 1");
    console.log("[api] PostgreSQL document storage connected");
    return {
      app: createApp(repository, "postgresql"),
      storage: "postgresql",
      pool,
    };
  } catch (error) {
    await pool.end();
    console.warn(
      "[api] PostgreSQL unavailable; using in-memory document storage",
      error instanceof Error ? error.message : error,
    );
    return {
      app: createApp(new MemoryDocumentRepository(), "memory"),
      storage: "memory",
      pool: null,
    };
  }
}

const state = await initialize();
const server = state.app.listen(port, "127.0.0.1", () => {
  console.log(
    `[api] listening on http://127.0.0.1:${port} (${state.storage} storage)`,
  );
});

function shutdown(signal: string): void {
  console.log(`[api] received ${signal}; shutting down`);
  server.close(async (error) => {
    if (error) {
      console.error("[api] shutdown failed", error);
      process.exitCode = 1;
    }
    if (state.pool) await state.pool.end();
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
