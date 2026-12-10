import { describe, expect, it } from "vitest";
import {
  channelForDocument,
  decodeCollaborationPayload,
  encodeCollaborationMessage,
  RedisCollaborationBridge,
} from "./redis.js";

describe("Redis collaboration bridge", () => {
  it("uses a document-specific channel", () => {
    expect(channelForDocument("document-123")).toBe(
      "document:document-123:updates",
    );
  });

  it("encodes and decodes binary Yjs updates", () => {
    const payload = new Uint8Array([0, 1, 2, 255]);
    const message = encodeCollaborationMessage("gateway-a", "sync", payload);

    expect(message.instanceId).toBe("gateway-a");
    expect(message.category).toBe("sync");
    expect(decodeCollaborationPayload(message)).toEqual(payload);
  });

  it("is explicitly disabled without Redis configuration", () => {
    const bridge = new RedisCollaborationBridge(undefined);
    expect(bridge.status).toBe("disabled");
  });
});
