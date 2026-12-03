import { useState } from "react";
import CodeStructureGraph from "./CodeStructureGraph";
import type { Review, StyleIssue } from "../../types";

type TabKey = "style" | "refactor" | "docs" | "tests" | "structure";

const SEVERITY_BADGE: Record<StyleIssue["severity"], string> = {
  info: "status-info",
  warning: "status-pending",
  error: "status-failed",
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" className="btn-surface-outline" onClick={handleCopy}>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function ReviewPanel({ review }: { review: Review }) {
  const [tab, setTab] = useState<TabKey>("style");

  const tabs: { key: TabKey; label: string }[] = [
    { key: "style", label: `Style Issues (${review.styleIssues.length})` },
    { key: "refactor", label: `Refactoring (${review.refactoringSuggestions.length})` },
    { key: "docs", label: "Documentation" },
    { key: "tests", label: "Unit Tests" },
    { key: "structure", label: "Structure" },
  ];

  return (
    <div className="review-panel">
      <div className="review-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`review-tab-btn ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="review-tab-content" key={tab}>
        {tab === "style" &&
          (review.styleIssues.length === 0 ? (
            <p className="text-muted-token mb-0">No style issues found. Nice work!</p>
          ) : (
            <ul className="list-unstyled d-flex flex-column gap-3 mb-0">
              {review.styleIssues.map((issue, i) => (
                <li className="review-issue-item" key={i}>
                  <div className="d-flex align-items-baseline flex-wrap gap-2">
                    <span className={`status-badge ${SEVERITY_BADGE[issue.severity]}`}>
                      {issue.severity}
                    </span>
                    <span className="font-monospace small text-subtle-token">
                      Line {issue.line}
                    </span>
                    <span className="small">{issue.message}</span>
                  </div>
                  {issue.suggestion && (
                    <pre className="review-code-block mt-2">
                      {issue.suggestion}
                    </pre>
                  )}
                </li>
              ))}
            </ul>
          ))}

        {tab === "refactor" &&
          (review.refactoringSuggestions.length === 0 ? (
            <p className="text-muted-token mb-0">No refactoring suggestions.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {review.refactoringSuggestions.map((r, i) => (
                <div className="review-refactor-card" key={i}>
                  <h3 className="h6 fw-semibold mb-1">{r.title}</h3>
                  <p className="text-muted-token small mb-3">{r.description}</p>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <span className="review-code-label">Before</span>
                      <pre className="review-code-block">
                        {r.before}
                      </pre>
                    </div>
                    <div className="col-md-6">
                      <span className="review-code-label">After</span>
                      <pre className="review-code-block">
                        {r.after}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === "docs" && (
          <div>
            <div className="d-flex justify-content-end mb-2">
              <CopyButton text={review.documentation} />
            </div>
            <pre className="review-code-block">
              {review.documentation}
            </pre>
          </div>
        )}

        {tab === "tests" && (
          <div>
            <div className="d-flex justify-content-end mb-2">
              <CopyButton text={review.unitTests} />
            </div>
            <pre className="review-code-block">
              {review.unitTests}
            </pre>
          </div>
        )}

        {tab === "structure" && (
          <CodeStructureGraph nodes={review.structure.nodes} edges={review.structure.edges} />
        )}
      </div>
    </div>
  );
}
