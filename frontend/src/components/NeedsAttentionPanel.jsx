import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CalendarClock, ChevronRight } from "lucide-react";
import { formatDate } from "../utils/dates.js";

const typeLabels = {
  overdue_follow_up: "Overdue follow-up",
  blocked_goal: "Blocked goal",
  overdue_goal: "Overdue goal",
  stale_evidence: "Evidence recency",
  upcoming_one_on_one: "Upcoming 1:1",
  legacy_follow_up: "Evidence follow-up",
  stale_recognition: "Recognition recency",
};

function NeedsAttentionPanel({ items = [] }) {
  const [severity, setSeverity] = useState("");
  const visibleItems = useMemo(
    () => items.filter((item) => !severity || item.severity === severity),
    [items, severity],
  );
  const highCount = items.filter((item) => item.severity === "high").length;
  const mediumCount = items.filter((item) => item.severity === "medium").length;
  const lowCount = items.filter((item) => item.severity === "low").length;

  return (
    <section className="attention-section">
      <div className="attention-heading">
        <div>
          <p className="profile-eyebrow">Manager priorities</p>
          <h2>Needs Attention</h2>
          <p>Deterministic signals from commitments, goals, conversations, and evidence recency.</p>
        </div>
      </div>

      {/* Severity counts live in the header as toggleable pills (Phase 3):
          the standalone summary strip and severity dropdown are gone. */}
      <div className="attention-header-pills">
        <button
          type="button"
          className={`attention-pill attention-pill-all${severity === "" ? " selected" : ""}`}
          onClick={() => setSeverity("")}
          aria-pressed={severity === ""}
        >
          <strong>{items.length}</strong> all
        </button>
        <button
          type="button"
          className={`attention-pill attention-pill-high${severity === "high" ? " selected" : ""}`}
          onClick={() => setSeverity(severity === "high" ? "" : "high")}
          aria-pressed={severity === "high"}
        >
          <strong>{highCount}</strong> high
        </button>
        <button
          type="button"
          className={`attention-pill attention-pill-medium${severity === "medium" ? " selected" : ""}`}
          onClick={() => setSeverity(severity === "medium" ? "" : "medium")}
          aria-pressed={severity === "medium"}
        >
          <strong>{mediumCount}</strong> medium
        </button>
        <button
          type="button"
          className={`attention-pill attention-pill-low${severity === "low" ? " selected" : ""}`}
          onClick={() => setSeverity(severity === "low" ? "" : "low")}
          aria-pressed={severity === "low"}
        >
          <strong>{lowCount}</strong> low
        </button>
      </div>

      <div className="attention-list">
        {visibleItems.length === 0 ? (
          <p className="attention-clear">No attention items match this filter.</p>
        ) : visibleItems.map((item) => (
          <Link
            className={`attention-item attention-item-${item.severity}`}
            to={`/engineers/${item.engineerId}?tab=${item.targetTab}`}
            key={`${item.itemType}-${item.engineerId}-${item.sourceId}`}
          >
            <div className="attention-icon">
              {item.itemType === "upcoming_one_on_one"
                ? <CalendarClock size={20} />
                : <AlertTriangle size={20} />}
            </div>
            <div className="attention-content">
              <div className="attention-meta">
                <span className={`attention-severity attention-severity-${item.severity}`}>{item.severity}</span>
                <span>{typeLabels[item.itemType] || item.itemType}</span>
                {item.dueDate && <time>{formatDate(item.dueDate)}</time>}
              </div>
              <h3>{item.engineerName}: {item.title}</h3>
              <p>{item.reason}</p>
            </div>
            <ChevronRight className="attention-chevron" size={20} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export default NeedsAttentionPanel;
