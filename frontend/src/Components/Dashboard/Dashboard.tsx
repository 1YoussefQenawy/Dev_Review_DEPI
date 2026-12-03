import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth-context";
import { snippetsApi } from "../../services/snippetsApi";
import { ApiError } from "../../services/api";
import type { Snippet, SnippetLanguage, SnippetStatus } from "../../types";

const CodeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
  </svg>
);
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const TrendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

const STATUS_BADGE: Record<SnippetStatus, string> = {
  analyzed: "status-analyzed",
  pending: "status-pending",
  failed: "status-failed",
};

type SortOrder = "newest" | "score-desc" | "score-asc";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SnippetStatus>("all");
  const [langFilter, setLangFilter] = useState<"all" | SnippetLanguage>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [showQuickAnalyze, setShowQuickAnalyze] = useState(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickLang, setQuickLang] = useState<SnippetLanguage>("javascript");
  const [quickCode, setQuickCode] = useState("");
  const [quickError, setQuickError] = useState("");
  const [quickSubmitting, setQuickSubmitting] = useState(false);

  const fetchSnippets = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const data = await snippetsApi.list();
      setSnippets(data);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchSnippets(false);
  }, [fetchSnippets]);

  const hasPending = useMemo(() => snippets.some((s) => s.status === "pending"), [snippets]);
  useEffect(() => {
    if (!hasPending) return;
    const timer = setInterval(() => {
      void fetchSnippets(false);
    }, 4000);
    return () => clearInterval(timer);
  }, [hasPending, fetchSnippets]);

  const metrics = useMemo(() => {
    const total = snippets.length;
    const analyzed = snippets.filter((s) => s.status === "analyzed");
    const pending = snippets.filter((s) => s.status === "pending");
    const failed = snippets.filter((s) => s.status === "failed");

    const scored = analyzed.filter((s) => typeof s.score === "number") as Array<Snippet & { score: number }>;
    const avgScore = scored.length
      ? Math.round(scored.reduce((acc, s) => acc + s.score, 0) / scored.length)
      : null;

    const jsCount = snippets.filter((s) => s.language === "javascript").length;
    const tsCount = snippets.filter((s) => s.language === "typescript").length;

    const highCount = scored.filter((s) => s.score >= 80).length;
    const mediumCount = scored.filter((s) => s.score >= 60 && s.score < 80).length;
    const lowCount = scored.filter((s) => s.score < 60).length;

    return {
      total,
      analyzedCount: analyzed.length,
      pendingCount: pending.length,
      failedCount: failed.length,
      avgScore,
      jsCount,
      tsCount,
      highCount,
      mediumCount,
      lowCount,
    };
  }, [snippets]);

  const filteredSnippets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = snippets.filter((s) => {
      if (q && !s.title.toLowerCase().includes(q)) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (langFilter !== "all" && s.language !== langFilter) return false;
      return true;
    });

    const sorted = [...list];
    if (sortOrder === "score-desc") {
      sorted.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    } else if (sortOrder === "score-asc") {
      sorted.sort((a, b) => (a.score ?? 999) - (b.score ?? 999));
    } else {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [snippets, search, statusFilter, langFilter, sortOrder]);

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    setDeletingId(id);
    try {
      await snippetsApi.remove(id);
      setSnippets((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete snippet");
    } finally {
      setDeletingId(null);
    }
  };

  const handleQuickAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    setQuickError("");
    if (!quickTitle.trim()) {
      setQuickError("Please enter a snippet title");
      return;
    }
    if (!quickCode.trim()) {
      setQuickError("Please paste code to analyze");
      return;
    }

    setQuickSubmitting(true);
    try {
      const created = await snippetsApi.create({
        title: quickTitle.trim(),
        language: quickLang,
        code: quickCode,
      });
      setSnippets((prev) => [created, ...prev]);
      setQuickTitle("");
      setQuickCode("");
      setShowQuickAnalyze(false);
      setStatusFilter("all");
      setLangFilter("all");
    } catch (err) {
      setQuickError(err instanceof ApiError ? err.message : "Failed to submit code");
    } finally {
      setQuickSubmitting(false);
    }
  };

  const jsPercent = metrics.total > 0 ? Math.round((metrics.jsCount / metrics.total) * 100) : 0;
  const tsPercent = metrics.total > 0 ? 100 - jsPercent : 0;

  return (
    <div className="app-page">
      <div className="container page-container">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">
              {user ? `Welcome back, ${user.name}` : "Your AI code review workspace"}
              {hasPending && (
                <span className="status-badge status-pending ms-2 align-middle">
                  <span className="spinner-border spinner-border-sm" style={{ width: "0.7rem", height: "0.7rem" }} />
                  AI analyzing...
                </span>
              )}
            </p>
          </div>
          <div className="d-flex align-items-center flex-wrap gap-2">
            <button
              type="button"
              className="btn-surface-outline"
              onClick={() => void fetchSnippets(true)}
              disabled={refreshing}
              title="Refresh live stats"
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
            <button
              type="button"
              className="btn-accent"
              onClick={() => setShowQuickAnalyze((v) => !v)}
            >
              {showQuickAnalyze ? "Close Quick Analyze" : "Quick Analyze"}
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger py-2 mb-4 d-flex justify-content-between align-items-center" role="alert">
            <span>{error}</span>
            <button type="button" className="btn-close btn-sm" aria-label="Close" onClick={() => setError("")} />
          </div>
        )}

        {showQuickAnalyze && (
          <div className="dash-section-card mb-4 dash-quick-drawer">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <h2 className="dash-section-title mb-0">Quick Paste &amp; AI Review</h2>
              <small className="text-subtle-token">Analyze directly without leaving the dashboard</small>
            </div>
            {quickError && (
              <div className="alert alert-danger py-2" role="alert">
                {quickError}
              </div>
            )}
            <form onSubmit={handleQuickAnalyze}>
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Snippet title (e.g. authMiddleware.ts)"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <select
                    className="form-select"
                    value={quickLang}
                    onChange={(e) => setQuickLang(e.target.value as SnippetLanguage)}
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                  </select>
                </div>
              </div>
              <div className="mb-3">
                <textarea
                  className="form-control font-monospace code-editor-textarea"
                  rows={6}
                  spellCheck={false}
                  placeholder="Paste your JS/TS code here for instant AI analysis..."
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value)}
                />
              </div>
              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn-surface-outline"
                  onClick={() => setShowQuickAnalyze(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quickSubmitting}
                  className="btn-accent"
                >
                  {quickSubmitting ? "Submitting..." : "Run AI Review"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="row g-3 g-md-4 mb-4">
          <div className="col-md-4">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setLangFilter("all");
                setSortOrder("newest");
              }}
              className={`dash-stat-card dash-stat-interactive w-100 text-start ${
                statusFilter === "all" && langFilter === "all" ? "dash-stat-active" : ""
              }`}
            >
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="dash-stat-icon">
                  <CodeIcon />
                </div>
                <span className="dash-stat-hint">Click to show all</span>
              </div>
              <p className="dash-stat-label">Total Snippets</p>
              <div className="dash-stat-value">{loading ? "..." : metrics.total}</div>
            </button>
          </div>

          <div className="col-md-4">
            <button
              type="button"
              onClick={() => setStatusFilter((prev) => (prev === "analyzed" ? "all" : "analyzed"))}
              className={`dash-stat-card dash-stat-interactive w-100 text-start ${
                statusFilter === "analyzed" ? "dash-stat-active" : ""
              }`}
            >
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="dash-stat-icon">
                  <SearchIcon />
                </div>
                <span className="dash-stat-hint">
                  {metrics.pendingCount > 0 ? `${metrics.pendingCount} pending` : "Click to filter"}
                </span>
              </div>
              <p className="dash-stat-label">Analyzed Reviews</p>
              <div className="dash-stat-value">{loading ? "..." : metrics.analyzedCount}</div>
            </button>
          </div>

          <div className="col-md-4">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("analyzed");
                setSortOrder((prev) => (prev === "score-desc" ? "score-asc" : "score-desc"));
              }}
              className={`dash-stat-card dash-stat-interactive w-100 text-start ${
                sortOrder !== "newest" ? "dash-stat-active" : ""
              }`}
            >
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div className="dash-stat-icon">
                  <TrendIcon />
                </div>
                <span className="dash-stat-hint">
                  {sortOrder === "score-desc" ? "Sorted: High → Low" : "Click to sort by score"}
                </span>
              </div>
              <p className="dash-stat-label">Average Score</p>
              <div className="d-flex align-items-baseline gap-2">
                <div className="dash-stat-value">
                  {loading ? "..." : metrics.avgScore !== null ? `${metrics.avgScore}` : "--"}
                </div>
                {metrics.avgScore !== null && <span className="text-subtle-token small">/ 100</span>}
              </div>
              {metrics.avgScore !== null && (
                <div className="dash-progress-track mt-2">
                  <div className="dash-progress-fill" style={{ width: `${metrics.avgScore}%` }} />
                </div>
              )}
            </button>
          </div>
        </div>

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="dash-section-card h-100 d-flex flex-column">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <div className="d-flex align-items-center gap-2">
                  <h2 className="dash-section-title mb-0">Recent Snippets</h2>
                  <span className="status-badge status-neutral tabular-nums">
                    {filteredSnippets.length}
                  </span>
                </div>

                <select
                  className="form-select form-select-sm w-auto"
                  aria-label="Sort snippets"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                >
                  <option value="newest">Newest First</option>
                  <option value="score-desc">Highest Score</option>
                  <option value="score-asc">Lowest Score</option>
                </select>
              </div>

              <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
                <input
                  type="search"
                  className="form-control form-control-sm flex-grow-1"
                  style={{ minWidth: "180px" }}
                  placeholder="Search snippets by title..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <div className="d-flex flex-wrap gap-1">
                  {(["all", "analyzed", "pending", "failed"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`dash-filter-pill ${statusFilter === st ? "active" : ""}`}
                    >
                      {st === "all" ? "All" : st.charAt(0).toUpperCase() + st.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="text-center py-5 my-auto">
                  <div className="spinner-border" role="status" />
                  <p className="dash-empty-text mt-3 mb-0">Loading your snippets...</p>
                </div>
              ) : filteredSnippets.length === 0 ? (
                <div className="text-center py-4 my-auto">
                  <p className="dash-empty-text mb-3">
                    {snippets.length === 0
                      ? "No snippets yet. Upload your first code for AI review."
                      : "No snippets match your current filter."}
                  </p>
                  {snippets.length === 0 ? (
                    <button
                      type="button"
                      className="btn-accent"
                      onClick={() => setShowQuickAnalyze(true)}
                    >
                      Paste Your First Snippet
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-surface-outline"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                        setLangFilter("all");
                      }}
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {filteredSnippets.slice(0, 6).map((s) => (
                    <div
                      key={s.id}
                      className="dash-snippet-row d-flex justify-content-between align-items-center flex-wrap gap-2"
                      onClick={() => navigate(`/snippets/${s.id}`)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          navigate(`/snippets/${s.id}`);
                        }
                      }}
                    >
                      <div className="d-flex flex-column min-w-0">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="text-truncate dash-snippet-title">
                            {s.title}
                          </span>
                          <span className="lang-badge">
                            {s.language === "typescript" ? "TS" : "JS"}
                          </span>
                          <span className={`status-badge ${STATUS_BADGE[s.status]}`}>
                            {s.status === "pending" && (
                              <span
                                className="spinner-border spinner-border-sm"
                                style={{ width: "0.65rem", height: "0.65rem" }}
                              />
                            )}
                            {s.status}
                          </span>
                        </div>
                        <small className="text-subtle-token mt-1">
                          {new Date(s.createdAt).toLocaleString()}
                        </small>
                      </div>

                      <div
                        className="d-flex align-items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="fw-semibold small tabular-nums me-1">
                          {s.score !== null ? `${s.score}/100` : "--"}
                        </span>
                        <Link to={`/snippets/${s.id}`} className="btn-surface-outline">
                          Review
                        </Link>
                        <button
                          type="button"
                          className="btn-danger-outline"
                          disabled={deletingId === s.id}
                          onClick={() => void handleDelete(s.id, s.title)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredSnippets.length > 6 && (
                    <div className="text-center pt-2">
                      <Link to="/snippets" className="link-accent small">
                        View all {filteredSnippets.length} snippets &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-4 d-flex flex-column gap-4">
            <div className="dash-section-card">
              <h2 className="dash-section-title">Quick Actions</h2>
              <div className="d-grid gap-2">
                <Link to="/upload" className="btn-accent w-100">
                  Upload File / Full Editor
                </Link>
                <Link to="/snippets" className="btn-surface-outline w-100">
                  View All Snippets
                </Link>
              </div>
            </div>

            <div className="dash-section-card flex-grow-1">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="dash-section-title mb-0">Workspace Insights</h2>
                {langFilter !== "all" && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 link-accent"
                    onClick={() => setLangFilter("all")}
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="mb-4">
                <div className="d-flex justify-content-between small mb-2">
                  <span className="text-subtle-token">Languages (click to filter)</span>
                  <span className="text-subtle-token tabular-nums">
                    {metrics.jsCount} JS · {metrics.tsCount} TS
                  </span>
                </div>

                <div className="d-flex flex-column gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLangFilter((prev) => (prev === "javascript" ? "all" : "javascript"))
                    }
                    className={`dash-lang-bar-btn ${langFilter === "javascript" ? "active" : ""}`}
                  >
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">JavaScript</span>
                      <span className="tabular-nums">{jsPercent}%</span>
                    </div>
                    <div className="dash-progress-track">
                      <div className="dash-progress-fill" style={{ width: `${jsPercent}%` }} />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setLangFilter((prev) => (prev === "typescript" ? "all" : "typescript"))
                    }
                    className={`dash-lang-bar-btn ${langFilter === "typescript" ? "active" : ""}`}
                  >
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">TypeScript</span>
                      <span className="tabular-nums">{tsPercent}%</span>
                    </div>
                    <div className="dash-progress-track">
                      <div className="dash-progress-fill" style={{ width: `${tsPercent}%` }} />
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <div className="small text-subtle-token mb-2">Review Quality Breakdown</div>
                <div className="d-flex justify-content-between gap-2 text-center">
                  <div className="dash-mini-metric flex-fill">
                    <div className="fw-semibold fs-5 tabular-nums" style={{ color: "var(--status-success-text)" }}>
                      {metrics.highCount}
                    </div>
                    <small className="text-subtle-token">80+</small>
                  </div>
                  <div className="dash-mini-metric flex-fill">
                    <div className="fw-semibold fs-5 tabular-nums" style={{ color: "var(--status-warning-text)" }}>
                      {metrics.mediumCount}
                    </div>
                    <small className="text-subtle-token">60–79</small>
                  </div>
                  <div className="dash-mini-metric flex-fill">
                    <div className="fw-semibold fs-5 tabular-nums" style={{ color: "var(--status-danger-text)" }}>
                      {metrics.lowCount}
                    </div>
                    <small className="text-subtle-token">&lt; 60</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}