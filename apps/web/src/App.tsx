import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Collaboration from "@tiptap/extension-collaboration";
import { prosemirrorJSONToYXmlFragment } from "y-prosemirror";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";
import type { DocumentRecord, DocumentSummary } from "@mini-google-docs/shared";

const API_URL = "http://127.0.0.1:3001";

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = (await response.json()) as {
      error?: { message?: string };
    };
    throw new Error(
      body.error?.message ?? "The request could not be completed.",
    );
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function Icon({
  name,
  size = 18,
}: {
  name:
    | "plus"
    | "search"
    | "grid"
    | "clock"
    | "trash"
    | "chevron"
    | "bold"
    | "italic"
    | "bullet"
    | "ordered"
    | "quote"
    | "undo"
    | "redo";
  size?: number;
}) {
  const paths: Record<typeof name, ReactNode> = {
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="11" cy="11" r="6" />
        <path d="m16 16 4 4" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    bold: (
      <>
        <path d="M7 5h6a3 3 0 0 1 0 6H7zM7 11h7a3.5 3.5 0 0 1 0 7H7z" />
      </>
    ),
    italic: <path d="M10 5h7M7 19h7M14 5l-4 14" />,
    bullet: (
      <>
        <circle cx="5" cy="7" r="1" fill="currentColor" />
        <circle cx="5" cy="12" r="1" fill="currentColor" />
        <circle cx="5" cy="17" r="1" fill="currentColor" />
        <path d="M9 7h10M9 12h10M9 17h10" />
      </>
    ),
    ordered: (
      <>
        <path d="M8 6h11M8 12h11M8 18h11M4 5v3M3.5 12H6l-2 3h2" />
      </>
    ),
    quote: (
      <>
        <path d="M9 11H5V7h4v8H5M19 11h-4V7h4v8h-4" />
      </>
    ),
    undo: <path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 5 5" />,
    redo: <path d="m15 7 5 5-5 5M20 12H10a5 5 0 0 0-5 5" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`toolbar-button ${active ? "active" : ""}`}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function formatRelative(date: string): string {
  const elapsed = Date.now() - new Date(date).getTime();
  const minutes = Math.max(1, Math.floor(elapsed / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function App() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [search, setSearch] = useState("");
  const [saveStatus, setSaveStatus] = useState<
    "loading" | "saved" | "saving" | "error"
  >("loading");
  const [pageError, setPageError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sharedDoc, setSharedDoc] = useState<Y.Doc | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    "connecting" | "connected" | "offline"
  >("offline");
  const activeIdRef = useRef<string | null>(null);

  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: [
        StarterKit,
        Placeholder.configure({
          placeholder: "Start writing...",
        }),
        ...(sharedDoc
          ? [
              Collaboration.configure({
                document: sharedDoc,
                field: "default",
              }),
            ]
          : []),
      ],
      content: {
        type: "doc",
        content: [{ type: "paragraph" }],
      },
    },
    [sharedDoc],
  );

  async function loadDocuments(preferredId?: string) {
    setPageError("");
    try {
      const list = await apiRequest<DocumentSummary[]>("/api/documents");
      setDocuments(list);
      if (preferredId) {
        await openDocument(preferredId);
      } else if (!activeIdRef.current && list[0]) {
        await openDocument(list[0].id);
      } else if (list.length === 0) {
        setActiveId(null);
        activeIdRef.current = null;
        setTitle("");
        editor?.commands.setContent({
          type: "doc",
          content: [{ type: "paragraph" }],
        });
        setSaveStatus("saved");
      }
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Documents could not be loaded.",
      );
    }
  }

  async function openDocument(id: string) {
    setSaveStatus("loading");
    setPageError("");
    try {
      const document = await apiRequest<DocumentRecord>(`/api/documents/${id}`);
      activeIdRef.current = document.id;
      setActiveId(document.id);
      setTitle(document.title);
      const ydoc = new Y.Doc();
      if (editor?.schema) {
        const fragment = ydoc.getXmlFragment("default");
        prosemirrorJSONToYXmlFragment(
          editor.schema,
          document.content ?? {
            type: "doc",
            content: [{ type: "paragraph" }],
          },
          fragment,
        );
      }
      setSharedDoc(ydoc);
      setSaveStatus("saved");
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Document could not be opened.",
      );
      setSaveStatus("error");
    }
  }

  useEffect(() => {
    async function initialize() {
      setPageError("");
      try {
        const list = await apiRequest<DocumentSummary[]>("/api/documents");
        setDocuments(list);
        if (list[0]) {
          const document = await apiRequest<DocumentRecord>(
            `/api/documents/${list[0].id}`,
          );
          activeIdRef.current = document.id;
          setActiveId(document.id);
          setTitle(document.title);
          const ydoc = new Y.Doc();
          if (editor?.schema) {
            const fragment = ydoc.getXmlFragment("default");
            prosemirrorJSONToYXmlFragment(
              editor.schema,
              document.content ?? {
                type: "doc",
                content: [{ type: "paragraph" }],
              },
              fragment,
            );
          }
          setSharedDoc(ydoc);
          setSaveStatus("saved");
        } else {
          setSaveStatus("saved");
        }
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : "Documents could not be loaded.",
        );
        setSaveStatus("error");
      }
    }
    void initialize();
  }, [editor]);

  useEffect(() => {
    if (!activeId || !sharedDoc) return;

    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let intentionallyClosed = false;

    const sendSync = (update: Uint8Array) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) return;
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, 0);
      syncProtocol.writeUpdate(encoder, update);
      socket.send(encoding.toUint8Array(encoder));
    };

    const handleYjsUpdate = (update: Uint8Array) => {
      setSaveStatus("saving");
      sendSync(update);
      window.setTimeout(() => setSaveStatus("saved"), 350);
    };

    const connect = () => {
      if (intentionallyClosed) return;
      setConnectionStatus("connecting");
      socket = new WebSocket("ws://127.0.0.1:3002/ws");
      socket.binaryType = "arraybuffer";

      socket.onopen = () => {
        socket?.send(
          JSON.stringify({
            type: "document.join",
            documentId: activeId,
          }),
        );
      };

      socket.onmessage = (event) => {
        if (typeof event.data === "string") {
          const message = JSON.parse(event.data) as {
            type?: string;
            code?: string;
            message?: string;
          };
          if (message.type === "document.joined") {
            setConnectionStatus("connected");
            setSaveStatus("saved");
          }
          if (message.type === "gateway.error") {
            setPageError(message.message ?? "Gateway synchronization failed.");
            setConnectionStatus("offline");
          }
          return;
        }

        const payload = new Uint8Array(event.data as ArrayBuffer);
        const decoder = decoding.createDecoder(payload);
        decoding.readVarUint(decoder);
        const encoder = encoding.createEncoder();
        syncProtocol.readSyncMessage(decoder, encoder, sharedDoc, socket);
        if (encoding.length(encoder) > 0) {
          socket?.send(encoding.toUint8Array(encoder));
        }
      };

      socket.onclose = () => {
        setConnectionStatus("offline");
        if (!intentionallyClosed) {
          reconnectTimer = window.setTimeout(connect, 1500);
        }
      };

      socket.onerror = () => {
        setConnectionStatus("offline");
      };
    };

    sharedDoc.on("update", handleYjsUpdate);
    connect();

    return () => {
      intentionallyClosed = true;
      sharedDoc.off("update", handleYjsUpdate);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [activeId, sharedDoc]);

  async function createDocument() {
    setSaveStatus("saving");
    setPageError("");
    try {
      const document = await apiRequest<DocumentRecord>("/api/documents", {
        method: "POST",
        body: JSON.stringify({
          title: "Untitled document",
          content: {
            type: "doc",
            content: [{ type: "paragraph" }],
          },
        }),
      });
      await loadDocuments(document.id);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Document could not be created.",
      );
      setSaveStatus("error");
    }
  }

  async function deleteDocument(id: string) {
    setPageError("");
    try {
      await apiRequest<void>(`/api/documents/${id}`, { method: "DELETE" });
      await loadDocuments();
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Document could not be deleted.",
      );
    }
  }

  async function renameDocument() {
    if (!activeId || !title.trim()) return;
    setSaveStatus("saving");
    try {
      await apiRequest<DocumentRecord>(`/api/documents/${activeId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: title.trim(),
          content: editor?.getJSON(),
        }),
      });
      setSaveStatus("saved");
      setDocuments((current) =>
        current.map((document) =>
          document.id === activeId
            ? {
                ...document,
                title: title.trim(),
                updatedAt: new Date().toISOString(),
              }
            : document,
        ),
      );
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Title could not be saved.",
      );
      setSaveStatus("error");
    }
  }

  const filteredDocuments = documents.filter((document) =>
    document.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M7 3h7l5 5v13H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" />
              <path d="M14 3v6h6M8 13h7M8 17h5" />
            </svg>
          </div>
          <span>Notionary</span>
        </div>

        <button className="new-document" type="button" onClick={createDocument}>
          <Icon name="plus" />
          <span>New document</span>
          <kbd>N</kbd>
        </button>

        <label className="search-box">
          <Icon name="search" size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
          />
          <kbd>⌘ K</kbd>
        </label>

        <nav className="sidebar-nav" aria-label="Document sections">
          <button className="nav-item active" type="button">
            <Icon name="grid" size={17} />
            <span>All documents</span>
            <small>{documents.length}</small>
          </button>
          <button className="nav-item" type="button">
            <Icon name="clock" size={17} />
            <span>Recent</span>
          </button>
        </nav>

        <div className="document-list">
          <div className="list-heading">
            <span>Documents</span>
            <span>{filteredDocuments.length}</span>
          </div>
          {filteredDocuments.map((document) => (
            <button
              key={document.id}
              className={`document-row ${document.id === activeId ? "active" : ""}`}
              type="button"
              onClick={() => void openDocument(document.id)}
            >
              <span className="document-icon">T</span>
              <span className="document-meta">
                <strong>{document.title}</strong>
                <small>{formatRelative(document.updatedAt)}</small>
              </span>
              <span
                className="delete-document"
                role="button"
                tabIndex={0}
                title="Delete document"
                onClick={(event) => {
                  event.stopPropagation();
                  void deleteDocument(document.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    void deleteDocument(document.id);
                  }
                }}
              >
                <Icon name="trash" size={14} />
              </span>
            </button>
          ))}
          {filteredDocuments.length === 0 && (
            <p className="empty-list">
              {documents.length === 0 ? "No documents yet" : "No matches"}
            </p>
          )}
        </div>

        <div className="sidebar-profile">
          <div className="avatar">AR</div>
          <div>
            <strong>Alex Rivera</strong>
            <small>Personal workspace</small>
          </div>
        </div>
      </aside>

      <section className="workspace">
        <header className="editor-topbar">
          <button
            className="sidebar-toggle"
            type="button"
            aria-label="Toggle sidebar"
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <Icon name="chevron" size={16} />
          </button>

          {activeId ? (
            <>
              <input
                className="title-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                onBlur={() => void renameDocument()}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void renameDocument();
                    event.currentTarget.blur();
                  }
                }}
                aria-label="Document title"
              />
              <div className={`save-status ${saveStatus}`}>
                <span />
                {saveStatus === "saved"
                  ? "Saved"
                  : saveStatus === "saving"
                    ? "Saving..."
                    : saveStatus === "error"
                      ? "Save failed"
                      : "Loading"}
              </div>
              <div className={`connection-status ${connectionStatus}`}>
                {connectionStatus === "connected"
                  ? "Live"
                  : connectionStatus === "connecting"
                    ? "Connecting"
                    : "Offline"}
              </div>
            </>
          ) : (
            <span className="editor-placeholder-title">Documents</span>
          )}
        </header>

        {pageError && (
          <div className="error-banner" role="alert">
            {pageError}
            <button
              type="button"
              onClick={() =>
                void loadDocuments(activeIdRef.current ?? undefined)
              }
            >
              Retry
            </button>
          </div>
        )}

        {activeId ? (
          <>
            <div className="toolbar" role="toolbar" aria-label="Formatting">
              <ToolbarButton
                label="Bold"
                active={editor?.isActive("bold") ?? false}
                onClick={() => {
                  editor?.chain().focus().toggleBold().run();
                }}
              >
                <Icon name="bold" size={16} />
              </ToolbarButton>
              <ToolbarButton
                label="Italic"
                active={editor?.isActive("italic") ?? false}
                onClick={() => {
                  editor?.chain().focus().toggleItalic().run();
                }}
              >
                <Icon name="italic" size={16} />
              </ToolbarButton>
              <span className="toolbar-divider" />
              <ToolbarButton
                label="Bullet list"
                active={editor?.isActive("bulletList") ?? false}
                onClick={() => {
                  editor?.chain().focus().toggleBulletList().run();
                }}
              >
                <Icon name="bullet" size={16} />
              </ToolbarButton>
              <ToolbarButton
                label="Ordered list"
                active={editor?.isActive("orderedList") ?? false}
                onClick={() => {
                  editor?.chain().focus().toggleOrderedList().run();
                }}
              >
                <Icon name="ordered" size={16} />
              </ToolbarButton>
              <ToolbarButton
                label="Blockquote"
                active={editor?.isActive("blockquote") ?? false}
                onClick={() => {
                  editor?.chain().focus().toggleBlockquote().run();
                }}
              >
                <Icon name="quote" size={16} />
              </ToolbarButton>
              <span className="toolbar-divider" />
              <ToolbarButton
                label="Undo"
                onClick={() => editor?.chain().focus().undo().run()}
              >
                <Icon name="undo" size={16} />
              </ToolbarButton>
              <ToolbarButton
                label="Redo"
                onClick={() => editor?.chain().focus().redo().run()}
              >
                <Icon name="redo" size={16} />
              </ToolbarButton>
            </div>

            <div className="editor-scroll">
              <article className="document-page">
                <EditorContent editor={editor} />
              </article>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-illustration">T</div>
            <h1>Create your first document</h1>
            <p>Capture ideas, notes, and plans in one focused workspace.</p>
            <button type="button" onClick={createDocument}>
              <Icon name="plus" />
              Create document
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
