import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CalendarClock, ClipboardCheck, Sparkles, Trash2 } from "lucide-react";

import { useToast } from "./Toast.jsx";
import { formatDate, formatDateTime } from "../utils/dates.js";
import {
  createAIAnalysis,
  createOneOnOne,
  deleteAIAnalysis,
  getAIAnalyses,
  getAIProviders,
  updateOneOnOne,
} from "../api/performanceApi.js";
import { splitSections } from "./aiInsightsSections.js";
import { parseTopicLines, formatTopicLines } from "./topicLines.js";

const PROVIDER_LABELS = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  gemini: "Google Gemini",
  azure_openai: "Azure OpenAI",
  openrouter: "OpenRouter",
  ollama: "Ollama",
};

// OneOnOnePrepPanel generates a manager-only pre-meeting brief for the next
// 1:1: recent accomplishments, open follow-ups, goals needing discussion,
// recurring topics, and evidence-grounded suggested questions. Briefs are
// advisory output built from stored evidence — review before relying on them.
//
// Suggested questions can be selected and appended to the manager topics of a
// scheduled 1:1; when no meeting is scheduled the panel offers to create one.
// The meeting list comes from the profile page (single source of truth) and
// onMeetingChanged triggers a page reload so the 1:1 history panel reflects
// changes immediately.
function OneOnOnePrepPanel({
  engineerId,
  nextMeetingDate,
  meetings,
  onMeetingChanged,
  highlightMeetingId = "",
}) {
  const [providers, setProviders] = useState([]);
  const [providerId, setProviderId] = useState("");
  const [analyses, setAnalyses] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [checkedQuestions, setCheckedQuestions] = useState({});
  const [selectedMeetingId, setSelectedMeetingId] = useState("");
  const [addingQuestions, setAddingQuestions] = useState(false);
  const [newMeetingDate, setNewMeetingDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const { showToast } = useToast();

  async function loadPanel() {
    try {
      setError("");
      const [providerData, analysisData] = await Promise.all([
        getAIProviders(),
        getAIAnalyses(engineerId, "one_on_one_prep"),
      ]);
      const enabled = (Array.isArray(providerData) ? providerData : []).filter(
        (item) => item.enabled,
      );
      setProviders(enabled);
      setProviderId((current) => current || (enabled[0]?.provider ?? ""));
      setAnalyses(Array.isArray(analysisData) ? analysisData : []);
      setSelectedId((current) => current ?? analysisData[0]?.id ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPanel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineerId]);

  // Default the question target to the next scheduled 1:1 — the same
  // upcoming-meeting anchor the prep banner uses. Recomputed from the prop
  // so it follows page reloads.
  const meetingList = Array.isArray(meetings) ? meetings : [];
  const todayStr = new Date().toISOString().slice(0, 10);
  const nextScheduledMeeting = meetingList
    .filter(
      (meeting) =>
        meeting.status === "scheduled" && meeting.meetingDate >= todayStr,
    )
    .sort((first, second) =>
      first.meetingDate.localeCompare(second.meetingDate),
    )[0];
  useEffect(() => {
    // An explicit meeting from the launcher (e.g. the prep button on a
    // specific scheduled meeting card) wins over the next-scheduled default.
    setSelectedMeetingId(
      (current) => current || highlightMeetingId || nextScheduledMeeting?.id || "",
    );
  }, [nextScheduledMeeting?.id, highlightMeetingId]);

  async function handleGenerate() {
    try {
      setGenerating(true);
      setError("");
      setCheckedQuestions({});
      const created = await createAIAnalysis(engineerId, {
        provider: providerId,
        kind: "one_on_one_prep",
      });
      setAnalyses((current) => [created, ...current]);
      setSelectedId(created.id);
      showToast("Prep brief generated");
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDelete(analysisId) {
    try {
      setError("");
      await deleteAIAnalysis(analysisId);
      setAnalyses((current) => current.filter((item) => item.id !== analysisId));
      setSelectedId((current) =>
        current === analysisId
          ? (analyses.find((item) => item.id !== analysisId)?.id ?? null)
          : current,
      );
      showToast("Prep brief removed");
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleQuestion(question) {
    setCheckedQuestions((current) => ({
      ...current,
      [question]: !current[question],
    }));
  }

  async function handleCreateMeetingWithQuestions() {
    try {
      setCreatingMeeting(true);
      setError("");
      const created = await createOneOnOne(engineerId, {
        meetingDate: newMeetingDate,
        status: "scheduled",
        managerTopics: formatTopicLines(
          selectedQuestions.map((text) => ({ text, addressed: false })),
        ),
      });
      setSelectedMeetingId(created.id);
      setCheckedQuestions({});
      showToast("1:1 scheduled with questions");
      if (onMeetingChanged) {
        // The page reloads its meeting list so the 1:1 history panel and
        // this panel stay in sync.
        await onMeetingChanged();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingMeeting(false);
    }
  }

  async function handleAddQuestionsToMeeting() {
    const meeting = meetingList.find((item) => item.id === selectedMeetingId);
    if (!meeting) {
      return;
    }
    try {
      setAddingQuestions(true);
      setError("");
      // Appended questions keep the "[ ] question" marker format so the 1:1
      // panel can track each one as open/addressed without reformatting the
      // manager's pre-existing topic lines.
      const merged = [
        ...parseTopicLines(meeting.managerTopics),
        ...selectedQuestions.map((text) => ({ text, addressed: false })),
      ];
      await updateOneOnOne(meeting.id, {
        ...meeting,
        managerTopics: formatTopicLines(merged),
      });
      setCheckedQuestions({});
      showToast("Questions added to 1:1");
      if (onMeetingChanged) {
        await onMeetingChanged();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingQuestions(false);
    }
  }

  if (loading) {
    return <p>Loading 1:1 prep...</p>;
  }

  const selected = analyses.find((item) => item.id === selectedId) || null;

  // Suggested questions are parsed out of the brief's `## Suggested Questions`
  // section as markdown list items — the model is instructed to produce 4-6
  // of them. Only genuine list lines qualify; the section's closing prose
  // (e.g. an italic evidence-caveats paragraph) must not become selectable.
  const suggestedQuestions = selected
    ? (splitSections(selected.outputMarkdown)
        .get("Suggested Questions") || "")
        .split("\n")
        .map((line) => {
          const item = line.match(/^\s*(?:[-*]\s+|\d+\.\s+)(.+)$/);
          return item ? item[1].trim() : null;
        })
        .filter(Boolean)
    : [];
  const checkedCount = Object.values(checkedQuestions).filter(Boolean).length;
  const checkedList = suggestedQuestions.filter(
    (question) => checkedQuestions[question],
  );
  const selectedQuestions = checkedList.length > 0 ? checkedList : [];
  const scheduledMeetings = meetingList
    .filter((meeting) => meeting.status === "scheduled")
    .sort((first, second) =>
      first.meetingDate.localeCompare(second.meetingDate),
    );
  const hasScheduledMeeting = scheduledMeetings.length > 0;
  const targetMeeting = meetingList.find(
    (item) => item.id === selectedMeetingId,
  );

  return (
    <section className="panel-section">
      <div className="settings-section-heading">
        <h2>
          <Sparkles size={18} /> 1:1 Prep Brief
        </h2>
        <p className="settings-description">
          Prepare for the next one-on-one: recent accomplishments, open
          follow-ups, goals needing discussion, recurring topics, and suggested
          questions grounded in this engineer's records. Briefs are
          AI-generated from stored evidence — review before use and verify
          statements against the source records.
        </p>
      </div>

      {nextMeetingDate && (
        <div className="one-on-one-prep-banner">
          <CalendarClock size={15} />
          Preparing for 1:1 on {formatDate(nextMeetingDate)}
        </div>
      )}

      {providers.length === 0 ? (
        <div className="panel-empty-state">
          No AI provider is enabled.{" "}
          <Link to="/settings">Configure one in Settings</Link> to generate
          prep briefs.
        </div>
      ) : (
        <>
          <div className="one-on-one-prep-generate">
            <button
              type="button"
              className="one-on-one-prep-generate-button"
              onClick={handleGenerate}
              disabled={generating || !providerId}
            >
              <Sparkles size={16} />
              {generating
                ? "Preparing the brief — this can take up to two minutes..."
                : "Generate prep brief"}
            </button>
          </div>
          <div className="ai-insights-controls">
            <label>
              Provider
              <select
                value={providerId}
                onChange={(event) => setProviderId(event.target.value)}
                disabled={generating}
              >
                {providers.map((provider) => (
                  <option key={provider.provider} value={provider.provider}>
                    {PROVIDER_LABELS[provider.provider] || provider.provider}
                    {provider.model ? ` — ${provider.model}` : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}

      {error && <div className="error">Error: {error}</div>}

      {analyses.length > 0 && (
        <div className="ai-insights-history">
          {analyses.map((analysis) => (
            <button
              key={analysis.id}
              type="button"
              className={
                "ai-insights-history-item" +
                (analysis.id === selectedId ? " selected" : "")
              }
              onClick={() => setSelectedId(analysis.id)}
            >
              <span className="ai-insights-history-title">
                {PROVIDER_LABELS[analysis.provider] || analysis.provider}
                {analysis.model ? ` · ${analysis.model}` : ""}
              </span>
              <span className="ai-insights-history-meta">
                {formatDateTime(analysis.createdAt)}
              </span>
              <span
                role="button"
                tabIndex={0}
                className="icon-button danger"
                aria-label="Delete prep brief"
                onClick={(event) => {
                  event.stopPropagation();
                  handleDelete(analysis.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    event.stopPropagation();
                    handleDelete(analysis.id);
                  }
                }}
              >
                <Trash2 size={15} />
              </span>
            </button>
          ))}
        </div>
      )}

      {selected && suggestedQuestions.length > 0 && (
        <div className="one-on-one-prep-questions">
          <h3>
            <ClipboardCheck size={16} /> Suggested questions
          </h3>
          <p className="field-help">
            Select questions to add to a scheduled 1:1 under Manager Topics.
          </p>
          <ul>
            {suggestedQuestions.map((question) => (
              <li key={question}>
                <label className="one-on-one-prep-question">
                  <input
                    type="checkbox"
                    checked={Boolean(checkedQuestions[question])}
                    onChange={() => toggleQuestion(question)}
                  />
                  <span>{question}</span>
                </label>
              </li>
            ))}
          </ul>

          {checkedCount > 0 && (
            <div className="one-on-one-prep-questions-actions">
              {hasScheduledMeeting ? (
                <>
                  <label>
                    Add to 1:1
                    <select
                      value={selectedMeetingId}
                      onChange={(event) =>
                        setSelectedMeetingId(event.target.value)
                      }
                      disabled={addingQuestions}
                    >
                      {scheduledMeetings.map((meeting) => (
                        <option key={meeting.id} value={meeting.id}>
                          {formatDate(meeting.meetingDate)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleAddQuestionsToMeeting}
                    disabled={addingQuestions || !targetMeeting}
                  >
                    {addingQuestions
                      ? "Adding..."
                      : `Add ${checkedCount} question${checkedCount === 1 ? "" : "s"} to Manager Topics`}
                  </button>
                </>
              ) : (
                <>
                  <label>
                    New 1:1 date
                    <input
                      type="date"
                      value={newMeetingDate}
                      onChange={(event) => setNewMeetingDate(event.target.value)}
                      disabled={creatingMeeting}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleCreateMeetingWithQuestions}
                    disabled={creatingMeeting}
                  >
                    {creatingMeeting
                      ? "Scheduling..."
                      : `Schedule 1:1 and add ${checkedCount} question${checkedCount === 1 ? "" : "s"}`}
                  </button>
                  <p className="field-help">
                    No 1:1 is scheduled yet — picking a date creates one with
                    these questions as the manager topics.
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {selected && (
        <article className="ai-insights-output">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {selected.outputMarkdown}
          </ReactMarkdown>
        </article>
      )}

      {analyses.length === 0 && !error && providers.length > 0 && (
        <p className="field-help">
          No prep brief yet. Generate one before the next one-on-one.
        </p>
      )}
    </section>
  );
}

export default OneOnOnePrepPanel;
