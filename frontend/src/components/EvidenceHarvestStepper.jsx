import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

// EvidenceHarvestStepper (Phase 4): the three evidence-harvest panels (Jira,
// GitHub, GitLab) become a compact provider toggle row — one provider
// expanded at a time, the rest collapsed to one-line summaries. This removes
// the Evidence tab's dominant scroll while keeping cross-provider comparison
// one click away.
const PROVIDER_LABELS = {
  jira: "Jira",
  github: "GitHub",
  gitlab: "GitLab",
};

export default function EvidenceHarvestStepper({ children }) {
  const [openProvider, setOpenProvider] = useState(null);

  return (
    <div className="evidence-harvest">
      <div
        className="evidence-harvest-row"
        role="tablist"
        aria-label="Evidence harvest providers"
      >
        {children.map((child) => {
          const provider = child?.props?.provider;
          const label = PROVIDER_LABELS[provider] || provider;

          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={openProvider === provider}
              className={`evidence-harvest-toggle${openProvider === provider ? " active" : ""}`}
              onClick={() =>
                setOpenProvider((current) =>
                  current === provider ? null : provider,
                )
              }
            >
              <span className="evidence-harvest-toggle-label">{label}</span>
              {child?.props?.summaryLine && (
                <span className="evidence-harvest-toggle-summary">
                  {child.props.summaryLine}
                </span>
              )}
              {openProvider === provider ? (
                <ChevronDown size={15} />
              ) : (
                <ChevronRight size={15} />
              )}
            </button>
          );
        })}
      </div>

      {children.map((child) =>
        child?.props?.provider === openProvider ? (
          <div className="evidence-harvest-body" key={child?.props?.provider}>
            {child}
          </div>
        ) : null,
      )}
    </div>
  );
}
