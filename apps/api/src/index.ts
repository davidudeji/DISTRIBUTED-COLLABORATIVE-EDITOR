import "dotenv/config";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { createHealthResponse } from "@mini-google-docs/shared";

const port = Number(process.env.API_PORT ?? 3001);

function sendJson(
  response: ServerResponse,
  status: number,
  body: unknown,
): void {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "http://127.0.0.1:5173",
  });
  response.end(JSON.stringify(body));
}

const server = createServer(
  (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? "localhost"}`,
    );

    if (request.method === "GET" && url.pathname === "/health") {
      const health = createHealthResponse("api");
      sendJson(response, 200, health);
      return;
    }

    sendJson(response, 404, {
      error: {
        code: "NOT_FOUND",
        message: "The requested API route does not exist.",
      },
    });
  },
);

server.listen(port, "127.0.0.1", () => {
  console.log(`[api] listening on http://127.0.0.1:${port}`);
});

function shutdown(signal: string): void {
  console.log(`[api] received ${signal}; shutting down`);
  server.close((error) => {
    if (error) {
      console.error("[api] shutdown failed", error);
      process.exitCode = 1;
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
