import { describe, expect, it } from "vitest";
import request from "supertest";
import { MemoryDocumentRepository } from "@mini-google-docs/database";
import { createApp } from "./app.js";

describe("document API", () => {
  it("creates, lists, updates, reopens, and deletes documents", async () => {
    const app = createApp(new MemoryDocumentRepository(), "memory");

    const created = await request(app)
      .post("/api/documents")
      .send({ title: "Launch plan", content: { type: "doc", content: [] } })
      .expect(201);

    expect(created.body.title).toBe("Launch plan");

    const list = await request(app).get("/api/documents").expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: created.body.id as string }),
      ]),
    );

    const updated = await request(app)
      .patch(`/api/documents/${created.body.id}`)
      .send({
        title: "Release plan",
        content: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Saved text" }],
            },
          ],
        },
      })
      .expect(200);
    expect(updated.body.title).toBe("Release plan");
    expect(updated.body.content).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Saved text" }],
        },
      ],
    });

    const reopened = await request(app)
      .get(`/api/documents/${created.body.id}`)
      .expect(200);
    expect(reopened.body.title).toBe("Release plan");
    expect(reopened.body.content).toEqual(updated.body.content);

    await request(app).delete(`/api/documents/${created.body.id}`).expect(204);
    await request(app).get(`/api/documents/${created.body.id}`).expect(404);
  });

  it("rejects invalid titles", async () => {
    const app = createApp(new MemoryDocumentRepository(), "memory");
    await request(app).post("/api/documents").send({ title: " " }).expect(400);
  });

  it("rejects invalid document content", async () => {
    const app = createApp(new MemoryDocumentRepository(), "memory");
    await request(app)
      .post("/api/documents")
      .send({ title: "Launch plan", content: "not-json" })
      .expect(400);
  });

  it("saves content changes without replacing the title", async () => {
    const app = createApp(new MemoryDocumentRepository(), "memory");
    const created = await request(app)
      .post("/api/documents")
      .send({ title: "Draft", content: { type: "doc", content: [] } })
      .expect(201);

    const content = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Autosaved text" }],
        },
      ],
    };
    const updated = await request(app)
      .patch(`/api/documents/${created.body.id}`)
      .send({ content })
      .expect(200);

    expect(updated.body.title).toBe("Draft");
    expect(updated.body.content).toEqual(content);
  });
});
