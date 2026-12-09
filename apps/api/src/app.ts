import "dotenv/config";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import type { DocumentRepository } from "@mini-google-docs/database";
import type { ApiError } from "@mini-google-docs/shared";

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sendError(
  response: Response,
  status: number,
  code: string,
  message: string,
): void {
  const body: ApiError = { error: { code, message } };
  response.status(status).json(body);
}

export function createApp(
  repository: DocumentRepository,
  storage: "postgresql" | "memory",
) {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    cors({
      origin: ["http://127.0.0.1:5173", "http://localhost:5173"],
    }),
  );
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", (_request, response) => {
    response.json({
      status: "ok",
      service: "api",
      timestamp: new Date().toISOString(),
      storage,
    });
  });

  app.post("/api/documents", async (request, response, next) => {
    try {
      const title =
        typeof request.body?.title === "string"
          ? request.body.title.trim()
          : "";
      if (!isText(title)) {
        sendError(
          response,
          400,
          "VALIDATION_ERROR",
          "Document title is required.",
        );
        return;
      }
      if (
        request.body?.content !== undefined &&
        !isJsonObject(request.body.content)
      ) {
        sendError(
          response,
          400,
          "VALIDATION_ERROR",
          "Document content must be a JSON object.",
        );
        return;
      }

      const document = await repository.create({
        title,
        ...(request.body.content !== undefined
          ? { content: request.body.content }
          : {}),
      });
      response.status(201).json(document);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/documents", async (_request, response, next) => {
    try {
      response.json(await repository.list());
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/documents/:id", async (request, response, next) => {
    try {
      const document = await repository.get(request.params.id);
      if (!document) {
        sendError(response, 404, "NOT_FOUND", "Document was not found.");
        return;
      }
      response.json(document);
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/documents/:id", async (request, response, next) => {
    try {
      const input: { title?: string; content?: Record<string, unknown> } = {};

      if (request.body?.title !== undefined) {
        if (!isText(request.body.title)) {
          sendError(
            response,
            400,
            "VALIDATION_ERROR",
            "Document title must be non-empty.",
          );
          return;
        }
        input.title = request.body.title.trim();
      }
      if (request.body?.content !== undefined) {
        if (!isJsonObject(request.body.content)) {
          sendError(
            response,
            400,
            "VALIDATION_ERROR",
            "Document content must be a JSON object.",
          );
          return;
        }
        input.content = request.body.content;
      }

      const document = await repository.update(request.params.id, input);
      if (!document) {
        sendError(response, 404, "NOT_FOUND", "Document was not found.");
        return;
      }
      response.json(document);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/documents/:id", async (request, response, next) => {
    try {
      if (!(await repository.delete(request.params.id))) {
        sendError(response, 404, "NOT_FOUND", "Document was not found.");
        return;
      }
      response.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.use(
    (
      error: unknown,
      _request: Request,
      response: Response,
      next: NextFunction,
    ) => {
      void next;
      console.error("[api] request failed", error);
      sendError(
        response,
        500,
        "INTERNAL_ERROR",
        "The document operation could not be completed.",
      );
    },
  );

  return app;
}
