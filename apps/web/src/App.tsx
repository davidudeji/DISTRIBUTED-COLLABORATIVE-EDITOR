import { useEffect, useState } from "react";
import type { HealthResponse } from "@mini-google-docs/shared";

function StatusDot({ status }: { status: "loading" | "ok" | "error" }) {
  return <span className={`status-dot ${status}`} aria-label={status} />;
}

export default function App() {
  const [apiStatus, setApiStatus] = useState<"loading" | "ok" | "error">(
    "loading",
  );
  const [gatewayStatus, setGatewayStatus] = useState<
    "loading" | "ok" | "error"
  >("loading");

  useEffect(() => {
    let cancelled = false;

    fetch("http://127.0.0.1:3001/health")
      .then((response) =>
        response.ok
          ? (response.json() as Promise<HealthResponse>)
          : Promise.reject(),
      )
      .then(() => {
        if (!cancelled) setApiStatus("ok");
      })
      .catch(() => {
        if (!cancelled) setApiStatus("error");
      });

    const socket = new WebSocket("ws://127.0.0.1:3002/ws");
    socket.onopen = () => {
      if (!cancelled) setGatewayStatus("ok");
    };
    socket.onerror = () => {
      if (!cancelled) setGatewayStatus("error");
    };
    socket.onclose = () => {
      if (!cancelled) setGatewayStatus("error");
    };

    return () => {
      cancelled = true;
      socket.close();
    };
  }, []);

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M7 3h7l5 5v13H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" />
              <path d="M14 3v6h6M8 13h7M8 17h5" />
            </svg>
          </div>
          <span>Notionary</span>
        </div>
        <div className="environment">Development workspace</div>
      </header>

      <section className="hero">
        <div className="eyebrow">Project foundation</div>
        <h1>
          Collaborative editing,
          <br />
          built for what&apos;s next.
        </h1>
        <p>
          The application shell is ready. Phase 0 establishes the strict
          TypeScript boundaries and independent services required for real-time
          collaboration.
        </p>

        <div className="status-grid">
          <article className="status-card">
            <div className="status-heading">
              <StatusDot status={apiStatus} />
              <span>REST API</span>
            </div>
            <strong>
              {apiStatus === "ok"
                ? "Operational"
                : apiStatus === "error"
                  ? "Unavailable"
                  : "Checking"}
            </strong>
            <small>127.0.0.1:3001</small>
          </article>
          <article className="status-card">
            <div className="status-heading">
              <StatusDot status={gatewayStatus} />
              <span>WebSocket gateway</span>
            </div>
            <strong>
              {gatewayStatus === "ok"
                ? "Connected"
                : gatewayStatus === "error"
                  ? "Unavailable"
                  : "Checking"}
            </strong>
            <small>127.0.0.1:3002 /ws</small>
          </article>
        </div>
      </section>

      <footer>
        <span>Phase 0 / Foundation</span>
        <span>React · Node.js · TypeScript · Yjs-ready</span>
      </footer>
    </main>
  );
}
