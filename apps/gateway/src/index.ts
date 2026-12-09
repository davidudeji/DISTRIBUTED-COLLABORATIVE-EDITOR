import "dotenv/config";
import { createServer } from "node:http";
import type { HealthResponse } from "@mini-google-docs/shared";
import { WebSocketServer } from "ws";

const port = Number(process.env.GATEWAY_PORT ?? 3002);
const server = createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    const health: HealthResponse = {
      status: "ok",
      service: "gateway",
      timestamp: new Date().toISOString(),
    };
    response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify(health));
    return;
  }

  response.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify({
    error: { code: "NOT_FOUND", message: "The requested gateway route does not exist." },
  }));
});

const sockets = new WebSocketServer({ server, path: "/ws" });
sockets.on("connection", (socket) => {
  socket.send(JSON.stringify({
    type: "gateway.ready",
    message: "Phase 0 foundation is ready.",
  }));
  socket.on("error", (error) => {
    console.error("[gateway] socket error", error);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[gateway] listening on ws://127.0.0.1:${port}/ws`);
});

function shutdown(signal: string): void {
  console.log(`[gateway] received ${signal}; shutting down`);
  sockets.close(() => {
    server.close((error) => {
      if (error) {
        console.error("[gateway] shutdown failed", error);
        process.exitCode = 1;
      }
    });
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
