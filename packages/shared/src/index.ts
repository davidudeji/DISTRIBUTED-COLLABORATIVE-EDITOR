export interface DocumentSummary {
  id: string;
  title: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRecord extends DocumentSummary {
  content: Record<string, unknown> | null;
}

export interface CreateDocumentInput {
  title: string;
  content?: Record<string, unknown>;
}

export interface UpdateDocumentInput {
  title?: string;
  content?: Record<string, unknown>;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

export interface HealthResponse {
  status: "ok";
  service: "api" | "gateway";
  timestamp: string;
  storage?: "postgresql" | "memory";
}

export function createHealthResponse(
  service: HealthResponse["service"],
  timestamp = new Date().toISOString(),
): HealthResponse {
  return { status: "ok", service, timestamp };
}
