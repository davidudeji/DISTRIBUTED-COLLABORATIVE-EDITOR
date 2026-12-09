import { describe, expect, it } from "vitest";
import { createHealthResponse } from "./index";

describe("createHealthResponse", () => {
  it("creates a stable API health payload", () => {
    expect(createHealthResponse("api", "2026-01-01T00:00:00.000Z")).toEqual({
      status: "ok",
      service: "api",
      timestamp: "2026-01-01T00:00:00.000Z",
    });
  });

  it("creates a stable gateway health payload", () => {
    expect(
      createHealthResponse("gateway", "2026-01-01T00:00:00.000Z").service,
    ).toBe("gateway");
  });
});
