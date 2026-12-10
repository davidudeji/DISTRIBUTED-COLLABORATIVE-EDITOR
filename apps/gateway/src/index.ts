import "dotenv/config";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { WebSocketServer, type RawData, type WebSocket } from "ws";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";
import { createHealthResponse } from "@mini-google-docs/shared";
import {
  Awareness,
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from "y-protocols/awareness";
import {
  decodeCollaborationPayload,
  RedisCollaborationBridge,
  type RedisCollaborationMessage,
} from "./redis.js";

const port = Number(process.env.GATEWAY_PORT ?? 3002);
const apiUrl = process.env.API_URL ?? "http://127.0.0.1:3001";
const maxMessageBytes = 2 * 1024 * 1024;
const redisBridge = new RedisCollaborationBridge(process.env.REDIS_URL);

interface Room {
  id: string;
  document: Y.Doc;
  awareness: Awareness;
  sockets: Set<WebSocket>;
  socketAwarenessClients: Map<WebSocket, Set<number>>;
}

const rooms = new Map<string, Room>();

function sendSyncStep1(socket: WebSocket, document: Y.Doc): void {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, 0);
  syncProtocol.writeSyncStep1(encoder, document);
  socket.send(encoding.toUint8Array(encoder));
}

function sendBinary(socket: WebSocket, payload: Uint8Array): void {
  if (socket.readyState === socket.OPEN) {
    socket.send(Buffer.from(payload), { binary: true });
  }
}

function rawDataToUint8Array(raw: RawData): Uint8Array {
  if (Buffer.isBuffer(raw)) {
    return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
  }
  if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
  return new Uint8Array(Buffer.concat(raw));
}

function broadcastRoom(
  room: Room,
  payload: Uint8Array,
  origin: WebSocket,
): void {
  for (const socket of room.sockets) {
    if (socket !== origin) sendBinary(socket, payload);
  }
}

function sendAwarenessUpdate(
  socket: WebSocket,
  room: Room,
  update: Uint8Array,
): void {
  if (socket.readyState !== socket.OPEN) return;
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, 1);
  encoding.writeVarUint8Array(encoder, update);
  sendBinary(socket, encoding.toUint8Array(encoder));
}

async function documentExists(documentId: string): Promise<boolean> {
  try {
    const response = await fetch(`${apiUrl}/api/documents/${documentId}`);
    return response.ok;
  } catch (error) {
    console.error("[gateway] document authorization lookup failed", error);
    return false;
  }
}

function closeWithError(
  socket: WebSocket,
  code: string,
  message: string,
): void {
  if (socket.readyState === socket.OPEN) {
    socket.send(
      JSON.stringify({
        type: "gateway.error",
        code,
        message,
      }),
    );
  }
  socket.close(4003, code);
}

const server = createServer((request, response) => {
  if (request.method === "GET" && request.url === "/health") {
    const health = createHealthResponse("gateway");
    response.writeHead(200, {
      "content-type": "application/json; charset=utf-8",
    });
    response.end(
      JSON.stringify({
        ...health,
        redis: redisBridge.status,
      }),
    );
    return;
  }

  response.writeHead(404, {
    "content-type": "application/json; charset=utf-8",
  });
  response.end(
    JSON.stringify({
      error: {
        code: "NOT_FOUND",
        message: "The requested gateway route does not exist.",
      },
    }),
  );
});

const sockets = new WebSocketServer({
  server,
  path: "/ws",
  maxPayload: maxMessageBytes,
});

sockets.on("connection", (socket) => {
  let joinedRoom: Room | null = null;
  let heartbeatActive = true;
  socket.on("pong", () => {
    heartbeatActive = true;
  });
  const heartbeat = setInterval(() => {
    if (socket.readyState !== socket.OPEN) {
      clearInterval(heartbeat);
      return;
    }
    if (!heartbeatActive) {
      socket.terminate();
      return;
    }
    heartbeatActive = false;
    socket.ping();
  }, 30_000);

  socket.on("close", () => {
    clearInterval(heartbeat);
    if (!joinedRoom) return;
    joinedRoom.sockets.delete(socket);
    const awarenessClients = joinedRoom.socketAwarenessClients.get(socket);
    if (awarenessClients?.size) {
      removeAwarenessStates(
        joinedRoom.awareness,
        [...awarenessClients],
        socket,
      );
    }
    joinedRoom.socketAwarenessClients.delete(socket);
    if (joinedRoom.sockets.size === 0) {
      joinedRoom.awareness.destroy();
      joinedRoom.document.destroy();
      rooms.delete(joinedRoom.id);
      void redisBridge.unsubscribe(joinedRoom.id).catch((error) => {
        console.error("[gateway] Redis unsubscribe failed", error);
      });
    }
  });

  socket.on("error", (error) => {
    console.error("[gateway] socket error", error);
  });

  socket.on("message", (raw, isBinary) => {
    const rawBytes = rawDataToUint8Array(raw);
    if (rawBytes.byteLength > maxMessageBytes) {
      closeWithError(
        socket,
        "MESSAGE_TOO_LARGE",
        "Message exceeds the size limit.",
      );
      return;
    }

    if (!isBinary) {
      void (async () => {
        try {
          const message = JSON.parse(Buffer.from(rawBytes).toString()) as {
            type?: unknown;
            documentId?: unknown;
          };
          if (message.type !== "document.join") {
            closeWithError(
              socket,
              "INVALID_MESSAGE",
              "Message type is not supported.",
            );
            return;
          }
          if (typeof message.documentId !== "string") {
            closeWithError(
              socket,
              "INVALID_DOCUMENT",
              "A document id is required.",
            );
            return;
          }

          if (!(await documentExists(message.documentId))) {
            closeWithError(
              socket,
              "DOCUMENT_NOT_FOUND",
              "Document access was denied.",
            );
            return;
          }

          let room = rooms.get(message.documentId);
          if (!room) {
            const document = new Y.Doc();
            const awareness = new Awareness(document);
            room = {
              id: message.documentId,
              document,
              awareness,
              sockets: new Set(),
              socketAwarenessClients: new Map(),
            };
            document.on("update", (update: Uint8Array, origin: unknown) => {
              if (origin === "redis") return;
              const encoder = encoding.createEncoder();
              encoding.writeVarUint(encoder, 0);
              syncProtocol.writeUpdate(encoder, update);
              const payload = encoding.toUint8Array(encoder);
              broadcastRoom(room!, payload, origin as WebSocket);
              void redisBridge
                .publish(room!.id, "sync", update)
                .catch((error) => {
                  console.error("[gateway] Redis sync publish failed", error);
                });
            });
            awareness.on(
              "update",
              (
                {
                  added,
                  updated,
                  removed,
                }: {
                  added: number[];
                  updated: number[];
                  removed: number[];
                },
                origin: unknown,
              ) => {
                if (origin === "redis") return;
                const clients = [
                  ...new Set([...added, ...updated, ...removed]),
                ];
                if (clients.length === 0) return;
                const update = encodeAwarenessUpdate(awareness, clients);
                for (const clientSocket of room!.sockets) {
                  if (clientSocket !== origin) {
                    sendAwarenessUpdate(clientSocket, room!, update);
                  }
                }
                void redisBridge
                  .publish(room!.id, "awareness", update)
                  .catch((error) => {
                    console.error(
                      "[gateway] Redis awareness publish failed",
                      error,
                    );
                  });
              },
            );
            rooms.set(message.documentId, room);
            void redisBridge
              .subscribe(
                message.documentId,
                (redisMessage: RedisCollaborationMessage) => {
                  const payload = decodeCollaborationPayload(redisMessage);
                  if (redisMessage.category === "sync") {
                    Y.applyUpdate(room!.document, payload, "redis");
                    for (const clientSocket of room!.sockets) {
                      const encoder = encoding.createEncoder();
                      encoding.writeVarUint(encoder, 0);
                      syncProtocol.writeUpdate(encoder, payload);
                      sendBinary(clientSocket, encoding.toUint8Array(encoder));
                    }
                    return;
                  }
                  applyAwarenessUpdate(room!.awareness, payload, "redis");
                  for (const clientSocket of room!.sockets) {
                    sendAwarenessUpdate(clientSocket, room!, payload);
                  }
                },
              )
              .catch((error) => {
                console.error("[gateway] Redis subscribe failed", error);
              });
          }

          joinedRoom = room;
          room.sockets.add(socket);
          socket.send(
            JSON.stringify({
              type: "document.joined",
              documentId: room.id,
              sessionId: randomUUID(),
            }),
          );
          if (room.awareness.states.size > 0) {
            sendAwarenessUpdate(
              socket,
              room,
              encodeAwarenessUpdate(room.awareness, [
                ...room.awareness.states.keys(),
              ]),
            );
          }
          sendSyncStep1(socket, room.document);
        } catch (error) {
          console.error("[gateway] join failed", error);
          closeWithError(
            socket,
            "JOIN_FAILED",
            "Document could not be joined.",
          );
        }
      })();
      return;
    }

    if (!joinedRoom) {
      closeWithError(
        socket,
        "JOIN_REQUIRED",
        "Join a document before sending updates.",
      );
      return;
    }

    const payload = rawBytes;
    const decoder = decoding.createDecoder(payload);
    const protocolCategory = decoding.readVarUint(decoder);

    if (protocolCategory === 1) {
      const update = decoding.readVarUint8Array(decoder);
      const updateAwareness = new Awareness(joinedRoom.document);
      applyAwarenessUpdate(updateAwareness, update, socket);
      const clientIds = new Set(updateAwareness.states.keys());
      const knownClients =
        joinedRoom.socketAwarenessClients.get(socket) ?? new Set<number>();
      for (const clientId of clientIds) knownClients.add(clientId);
      joinedRoom.socketAwarenessClients.set(socket, knownClients);
      updateAwareness.destroy();

      applyAwarenessUpdate(joinedRoom.awareness, update, socket);
      return;
    }

    if (protocolCategory !== 0) {
      closeWithError(
        socket,
        "INVALID_SYNC_MESSAGE",
        "Unknown protocol category.",
      );
      return;
    }

    const syncType = decoding.readVarUint(decoder);

    if (syncType === syncProtocol.messageYjsSyncStep1) {
      const stateVector = decoding.readVarUint8Array(decoder);
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, 0);
      syncProtocol.writeSyncStep2(encoder, joinedRoom.document, stateVector);
      sendBinary(socket, encoding.toUint8Array(encoder));
      return;
    }

    if (
      syncType === syncProtocol.messageYjsSyncStep2 ||
      syncType === syncProtocol.messageYjsUpdate
    ) {
      const update = decoding.readVarUint8Array(decoder);
      Y.applyUpdate(joinedRoom.document, update, socket);
      return;
    }

    closeWithError(socket, "INVALID_SYNC_MESSAGE", "Unknown Yjs sync message.");
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[gateway] listening on ws://127.0.0.1:${port}/ws`);
});

function shutdown(signal: string): void {
  console.log(`[gateway] received ${signal}; shutting down`);
  sockets.close(() => {
    for (const room of rooms.values()) room.document.destroy();
    rooms.clear();
    void redisBridge.disconnect().finally(() => {
      server.close((error) => {
        if (error) {
          console.error("[gateway] shutdown failed", error);
          process.exitCode = 1;
        }
      });
    });
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
