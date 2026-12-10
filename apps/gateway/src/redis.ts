import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";

export type RedisMessageCategory = "sync" | "awareness";

export interface RedisCollaborationMessage {
  instanceId: string;
  category: RedisMessageCategory;
  payload: string;
}

export function channelForDocument(documentId: string): string {
  return `document:${documentId}:updates`;
}

export function encodeCollaborationMessage(
  instanceId: string,
  category: RedisMessageCategory,
  payload: Uint8Array,
): RedisCollaborationMessage {
  return {
    instanceId,
    category,
    payload: Buffer.from(payload).toString("base64"),
  };
}

export function decodeCollaborationPayload(
  message: RedisCollaborationMessage,
): Uint8Array {
  return new Uint8Array(Buffer.from(message.payload, "base64"));
}

export class RedisCollaborationBridge {
  readonly instanceId: string;
  readonly publisher: Redis | null;
  readonly subscriber: Redis | null;
  private readonly subscriptions = new Map<
    string,
    (message: RedisCollaborationMessage) => void
  >();

  constructor(redisUrl: string | undefined, instanceId = cryptoRandomId()) {
    this.instanceId = instanceId;
    if (!redisUrl) {
      this.publisher = null;
      this.subscriber = null;
      return;
    }

    this.publisher = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
    });
    this.subscriber = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
    });

    this.subscriber.on("message", (channel, serialized) => {
      try {
        const message = JSON.parse(serialized) as RedisCollaborationMessage;
        if (
          message.instanceId === this.instanceId ||
          (message.category !== "sync" && message.category !== "awareness")
        ) {
          return;
        }
        this.subscriptions.get(channel)?.(message);
      } catch (error) {
        console.error("[gateway] invalid Redis collaboration message", error);
      }
    });

    this.publisher.on("error", (error) => {
      console.error("[gateway] Redis publisher error", error);
    });
    this.subscriber.on("error", (error) => {
      console.error("[gateway] Redis subscriber error", error);
    });
  }

  get status(): "disabled" | "connecting" | "connected" | "unavailable" {
    if (!this.publisher || !this.subscriber) return "disabled";
    if (
      this.publisher.status === "ready" &&
      this.subscriber.status === "ready"
    ) {
      return "connected";
    }
    if (this.publisher.status === "end" || this.subscriber.status === "end") {
      return "unavailable";
    }
    return "connecting";
  }

  async subscribe(
    documentId: string,
    handler: (message: RedisCollaborationMessage) => void,
  ): Promise<void> {
    if (!this.subscriber) return;
    const channel = channelForDocument(documentId);
    if (this.subscriptions.has(channel)) return;
    this.subscriptions.set(channel, handler);
    await this.subscriber.subscribe(channel);
  }

  async unsubscribe(documentId: string): Promise<void> {
    if (!this.subscriber) return;
    const channel = channelForDocument(documentId);
    this.subscriptions.delete(channel);
    await this.subscriber.unsubscribe(channel);
  }

  async publish(
    documentId: string,
    category: RedisMessageCategory,
    payload: Uint8Array,
  ): Promise<void> {
    if (!this.publisher) return;
    const message = encodeCollaborationMessage(
      this.instanceId,
      category,
      payload,
    );
    await this.publisher.publish(
      channelForDocument(documentId),
      JSON.stringify(message),
    );
  }

  async disconnect(): Promise<void> {
    await Promise.all([this.publisher?.quit(), this.subscriber?.quit()]);
  }
}

function cryptoRandomId(): string {
  return randomUUID();
}
