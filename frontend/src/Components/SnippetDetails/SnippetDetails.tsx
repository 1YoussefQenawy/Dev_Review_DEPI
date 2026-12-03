import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { snippetsApi } from "../../services/snippetsApi";
import { ApiError } from "../../services/api";
import ReviewPanel from "../AIReview/ReviewPanel";
import { highlightCodeLine } from "../../utils/codeHighlighter";
import type { Review, Snippet } from "../../types";

function scoreClass(score: number | null) {
  if (score === null) return "status-neutral";
  if (score >= 80) return "status-analyzed";
  if (score >= 60) return "status-pending";
  return "status-failed";
}

export default function SnippetDetails() {
  const { id } = useParams<{ id: string }>();

  const [snippet, setSnippet] = useState<Snippet | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewLoading, setReviewLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let pollTimer: any;

    snippetsApi
      .get(id)
      .then((data) => {
        if (!cancelled) setSnippet(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Failed to load snippet");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    let attempts = 0;
    const fetchReview = () => {
      snippetsApi
        .getReview(id)
        .then((data) => {
          if (!cancelled) {
            setReview(data);
            setReviewLoading(false);
            setReviewError("");
          }
        })
        .catch((err) => {
          if (cancelled) return;
          if (err?.message?.includes("Review not ready yet") && attempts < 150) {
            attempts++;
            pollTimer = setTimeout(fetchReview, 2500);
          } else {
            setReviewError(err instanceof ApiError ? err.message : "Review is not available");
            setReviewLoading(false);
          }
        });
    };

    fetchReview();

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [id]);

  const issueLines = useMemo(
    () => new Set(review?.styleIssues.map((i) => i.line) ?? []),
    [review]
  );

  if (loading) {
    return (
      <div className="app-page text-center py-5">
        <div className="spinner-border" role="status" />
        <p className="text-muted-token mt-3 mb-0">Loading snippet...</p>
      </div>
    );
  }

  if (error || !snippet) {
    return (
      <div className="app-page">
        <div className="container page-container">
          <div className="alert alert-danger" role="alert">
            {error || "Snippet not found"}
          </div>
          <Link to="/snippets" className="link-accent">
            Back to snippets
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page">
      <div className="container page-container">
        <Link to="/snippets" className="back-link">
          &larr; Back to snippets
        </Link>

        <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 my-3">
          <div>
            <h1 className="page-title text-break">{snippet.title}</h1>
            <div className="d-flex align-items-center gap-2 mt-2">
              <span className="lang-badge">
                {snippet.language === "typescript" ? "TS" : "JS"}
              </span>
              <small className="text-subtle-token">
                {new Date(snippet.createdAt).toLocaleDateString()}
              </small>
            </div>
          </div>
          <span className={`score-pill ${scoreClass(review?.score ?? snippet.score)}`}>
            Score: {review?.score ?? snippet.score ?? "--"}
          </span>
        </div>

        <section className="mb-4">
          <h2 className="section-heading-sm mb-3">Code</h2>
          <div className="code-window">
            <div className="code-window-header">
              <span className="code-window-title">{snippet.title}</span>
              <span className="code-window-lang">{snippet.language}</span>
            </div>
            <pre
              className="code-window-body"
              style={{ maxHeight: 440 }}
            >
              {snippet.code.split("\n").map((line, i) => (
                <div
                  key={i}
                  className={`code-window-line ${
                    issueLines.has(i + 1) ? "code-window-line-issue" : ""
                  }`}
                >
                  <span className="code-line-num">
                    {i + 1}
                  </span>
                  <span className="code-line-text">{highlightCodeLine(line)}</span>
                </div>
              ))}
            </pre>
          </div>
          {issueLines.size > 0 && (
            <small className="text-subtle-token d-block mt-2">
              Highlighted lines have style issues.
            </small>
          )}
        </section>

        <section>
          <h2 className="section-heading-sm mb-3">AI Review</h2>
          {reviewLoading ? (
            <div className="surface-card text-center py-5">
              <div className="spinner-border" role="status" />
              <p className="text-muted-token mt-3 mb-0">Analyzing your code...</p>
            </div>
          ) : reviewError || !review ? (
            <div className="alert alert-warning" role="alert">
              {reviewError || "Review is not available yet"}
            </div>
          ) : (
            <ReviewPanel review={review} />
          )}
        </section>
      </div>
    </div>
  );
}