import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { snippetsApi } from "../../services/snippetsApi";
import { ApiError } from "../../services/api";
import type { Snippet, SnippetStatus } from "../../types";

const BADGE: Record<SnippetStatus, string> = {
  analyzed: "status-analyzed",
  pending: "status-pending",
  failed: "status-failed",
};

export default function SnippetsList() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | SnippetStatus>("all");

  useEffect(() => {
    let cancelled = false;
    snippetsApi
      .list()
      .then((data) => {
        if (!cancelled) setSnippets(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load snippets");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(
    () =>
      snippets.filter(
        (s) =>
          s.title.toLowerCase().includes(search.toLowerCase()) &&
          (status === "all" || s.status === status)
      ),
    [snippets, search, status]
  );

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this snippet?")) return;
    try {
      await snippetsApi.remove(id);
      setSnippets((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete snippet");
    }
  };

  return (
    <div className="app-page">
      <div className="container page-container">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
          <h1 className="page-title">My Snippets</h1>
          <Link to="/upload" className="btn-accent">
            Upload New Code
          </Link>
        </div>

        {error && (
          <div className="alert alert-danger py-2" role="alert">
            {error}
          </div>
        )}

        <div className="row g-3 mb-4">
          <div className="col-md-8">
            <input
              type="search"
              className="form-control"
              placeholder="Search by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as "all" | SnippetStatus)}
            >
              <option value="all">All statuses</option>
              <option value="analyzed">Analyzed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border" role="status" />
            <p className="text-muted-token mt-3 mb-0">Loading snippets...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="surface-card p-5 text-center">
            <p className="text-muted-token mb-0">
              {snippets.length === 0
                ? "No snippets yet. Upload your first one!"
                : "No snippets match your search."}
            </p>
          </div>
        ) : (
          <div className="row g-3">
            {filtered.map((s) => (
              <div className="col-md-6 col-lg-4" key={s.id}>
                <div className="snippet-card h-100 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <Link
                      to={`/snippets/${s.id}`}
                      className="snippet-card-title"
                    >
                      {s.title}
                    </Link>
                    <span className={`status-badge ${BADGE[s.status]}`}>{s.status}</span>
                  </div>

                  <div className="d-flex align-items-center gap-2 mb-3">
                    <span className="lang-badge">
                      {s.language === "typescript" ? "TS" : "JS"}
                    </span>
                    <small className="text-subtle-token">
                      {new Date(s.createdAt).toLocaleDateString()}
                    </small>
                  </div>

                  <div className="snippet-card-footer d-flex justify-content-between align-items-center">
                    <span className="text-muted-token small tabular-nums">
                      Score: <strong className="text-primary-token">{s.score ?? "--"}</strong>
                    </span>
                    <button
                      type="button"
                      className="btn-danger-outline"
                      onClick={() => handleDelete(s.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}