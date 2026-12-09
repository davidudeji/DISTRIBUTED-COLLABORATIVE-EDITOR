import { describe, expect, it } from "vitest";
import { MemoryDocumentRepository } from "./index.js";

describe("MemoryDocumentRepository", () => {
  it("creates, updates, reopens, and deletes documents", async () => {
    const repository = new MemoryDocumentRepository();
    const created = await repository.create({
      title: "Project brief",
      content: { type: "doc", content: [] },
    });

    expect(await repository.get(created.id)).toEqual(created);

    const updated = await repository.update(created.id, {
      title: "Final brief",
    });
    expect(updated?.title).toBe("Final brief");
    expect(
      (await repository.list()).some((item) => item.id === created.id),
    ).toBe(true);

    expect(await repository.delete(created.id)).toBe(true);
    expect(await repository.get(created.id)).toBeNull();
  });
});
