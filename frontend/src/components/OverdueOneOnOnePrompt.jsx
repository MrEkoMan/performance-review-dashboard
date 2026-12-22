import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Box, Button, IconButton, Typography } from "@mui/material";
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../context/useAuth.js";
import { useToast } from "./Toast.jsx";
import { getEngineers, getOneOnOnes, updateOneOnOne } from "../api/performanceApi.js";
import { todayStr, formatDate } from "../utils/dates.js";
import { ONE_ON_ONES_CHANGED_EVENT } from "../utils/oneOnOneEvents.js";

const COLLAPSED_STORAGE_KEY = "overdueOneOnOnes.collapsed";

// Returns true when the meeting carries any substantive content a manager
// would consider "notes" — beyond the date, status, and empty fields the
// create flow seeds.
function meetingHasNotes(meeting) {
  return Boolean(
    (meeting.wins || "").trim() ||
      (meeting.challenges || "").trim() ||
      (meeting.careerDiscussion || "").trim() ||
      (meeting.feedback || "").trim() ||
      (meeting.managerTopics || "").trim() ||
      (meeting.engineerTopics || "").trim() ||
      (meeting.privateManagerNotes || "").trim() ||
      (meeting.sharedNotes || "").trim(),
  );
}

function readCollapsedPreference() {
  try {
    return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function writeCollapsedPreference(value) {
  try {
    window.localStorage.setItem(COLLAPSED_STORAGE_KEY, String(value));
  } catch {
    // Storage unavailable: collapse still works, it just does not persist.
  }
}

// Dispatched by the profile page after a 1:1 is created, updated, or deleted
// so the docked panel refreshes without a page reload; the event name lives
// in utils/oneOnOneEvents.js.

// OverdueOneOnOnePrompt docks a non-modal panel on the left edge listing every
// scheduled 1:1 whose date has passed. Unlike a blocking one-at-a-time dialog,
// the manager can see all flagged 1:1s together, jump straight to any one to
// enter notes, or mark those with notes completed — while the rest of the app
// stays usable. The panel never disappears: it collapses to a slim edge strip
// so it is always one click away.
function OverdueOneOnOnePrompt() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState([]);
  const [checked, setChecked] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsedPreference);
  const [completingId, setCompletingId] = useState(null);

  const isManager = user?.role === "manager";

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current;
      writeCollapsedPreference(next);
      return next;
    });
  }

  useEffect(() => {
    if (!isManager) {
      return undefined;
    }
    let cancelled = false;
    async function load() {
      try {
        const meetings = await getOneOnOnesAll();
        if (cancelled) {
          return;
        }
        const today = todayStr();
        setPending(
          (Array.isArray(meetings) ? meetings : [])
            .filter(
              (meeting) =>
                meeting.status === "scheduled" &&
                meeting.meetingDate &&
                meeting.meetingDate < today,
            )
            .sort((first, second) =>
              first.meetingDate.localeCompare(second.meetingDate),
            ),
        );
      } catch {
        // Non-critical: the tool stays usable when the panel cannot load.
      } finally {
        if (!cancelled) {
          setChecked(true);
        }
      }
    }
    load();
    // Re-check on navigation and whenever the profile page saves a 1:1 so
    // the queue reflects notes recorded / meetings completed elsewhere.
    const handleChanged = () => {
      load();
    };
    window.addEventListener(ONE_ON_ONES_CHANGED_EVENT, handleChanged);
    return () => {
      cancelled = true;
      window.removeEventListener(ONE_ON_ONES_CHANGED_EVENT, handleChanged);
    };
  }, [isManager, location.key]);

  async function markCompleted(meeting) {
    try {
      setCompletingId(meeting.id);
      const payload = { ...meeting };
      delete payload.engineerName;
      await updateOneOnOne(meeting.id, { ...payload, status: "completed" });
      showToast(`1:1 from ${formatDate(meeting.meetingDate)} marked completed`);
      setPending((current) => current.filter((item) => item.id !== meeting.id));
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setCompletingId(null);
    }
  }

  function enterNotes(meeting) {
    navigate(
      `/engineers/${meeting.engineerId}?tab=one-on-ones&meeting=${meeting.id}&edit=1`,
    );
  }

  if (!isManager || !checked) {
    return null;
  }

  // Collapsed: a slim strip (or bottom pill on mobile) that stays on screen
  // so the queue is always one click away.
  if (collapsed) {
    return (
      <Box
        component="aside"
        aria-label="Overdue 1:1s"
        className="overdue-one-on-one-panel overdue-one-on-one-panel-collapsed"
        sx={{
          display: "flex",
          flexDirection: { xs: "row", md: "column" },
          alignItems: "center",
          gap: { xs: 1, md: 1 },
          flex: "0 0 auto",
          position: { xs: "fixed", md: "sticky" },
          top: { xs: "auto", md: 80 },
          left: { xs: 12, md: "auto" },
          bottom: { xs: 12, md: "auto" },
          zIndex: { xs: (theme) => theme.zIndex.drawer + 1, md: "auto" },
          width: { xs: "auto", md: 44 },
          mt: { xs: 0, md: 8 },
          mb: { xs: 0, md: 2 },
          ml: { xs: 0, md: 2 },
          px: { xs: 1.5, md: 0 },
          py: { xs: 0.75, md: 1.25 },
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
          boxShadow: { xs: 4, md: 0 },
        }}
      >
        <IconButton
          size="small"
          aria-label="Expand overdue 1:1s panel"
          title="Expand overdue 1:1s"
          onClick={toggleCollapsed}
        >
          <ChevronRight size={18} />
        </IconButton>
        <CalendarClock size={17} aria-hidden="true" />
        {pending.length > 0 ? (
          <span
            className="overdue-one-on-one-collapsed-count"
            title={`${pending.length} overdue 1:1${pending.length === 1 ? "" : "s"}`}
          >
            {pending.length}
          </span>
        ) : (
          <CheckCircle2 size={17} className="overdue-one-on-one-collapsed-done" aria-hidden="true" />
        )}
        <Typography
          variant="caption"
          sx={{ display: { xs: "block", md: "none" }, fontWeight: 600, whiteSpace: "nowrap" }}
        >
          Overdue 1:1s
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      component="aside"
      aria-label="Overdue 1:1s"
      className="overdue-one-on-one-panel"
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: "0 0 auto",
        position: { xs: "fixed", md: "sticky" },
        top: { xs: "auto", md: 80 },
        left: { xs: 12, md: "auto" },
        right: { xs: 12, md: "auto" },
        bottom: { xs: 12, md: "auto" },
        zIndex: { xs: (theme) => theme.zIndex.drawer + 1, md: "auto" },
        width: { xs: "auto", md: 320 },
        maxHeight: { xs: "45vh", md: "calc(100vh - 96px)" },
        alignSelf: { xs: "auto", md: "flex-start" },
        mt: { xs: 0, md: 8 },
        mb: { xs: 0, md: 2 },
        ml: { xs: 0, md: 2 },
        overflowY: "auto",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
        boxShadow: { xs: 4, md: 0 },
      }}
    >
      <Box className="overdue-one-on-one-panel-header">
        <Typography
          variant="subtitle1"
          component="h2"
          sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 600 }}
        >
          <CalendarClock size={17} />
          Overdue 1:1s ({pending.length})
        </Typography>
        <IconButton
          size="small"
          aria-label="Collapse overdue 1:1s panel"
          title="Collapse to edge"
          onClick={toggleCollapsed}
        >
          <ChevronLeft size={16} />
        </IconButton>
      </Box>

      {pending.length === 0 ? (
        <Box className="overdue-one-on-one-empty">
          <CheckCircle2 size={24} className="overdue-one-on-one-empty-icon" aria-hidden="true" />
          <p>There&apos;s nothing. Well Done!</p>
        </Box>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Scheduled 1:1s whose date has passed. Open one to enter notes, or
            mark it completed once notes are recorded.
          </Typography>
          <ul className="overdue-one-on-one-list">
            {pending.map((meeting) => {
              const hasNotes = meetingHasNotes(meeting);
              const busy = completingId === meeting.id;
              return (
                <li className="overdue-one-on-one-item" key={meeting.id}>
                  <div className="overdue-one-on-one-item-heading">
                    <strong>
                      {meeting.engineerName || `Engineer #${meeting.engineerId}`}
                    </strong>
                    <span
                      className={`overdue-one-on-one-badge ${hasNotes ? "has-notes" : "needs-notes"}`}
                    >
                      {hasNotes ? "Notes recorded" : "Needs notes"}
                    </span>
                  </div>
                  <p className="overdue-one-on-one-date">
                    {`1:1 on ${formatDate(meeting.meetingDate)} has passed`}
                  </p>
                  <p className="overdue-one-on-one-hint">
                    {hasNotes
                      ? "Notes recorded. Review the notes, or mark it completed."
                      : "No notes recorded. Enter notes so the conversation is captured."}
                  </p>
                  <div className="overdue-one-on-one-actions">
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => enterNotes(meeting)}
                      disabled={busy}
                    >
                      Enter notes
                    </Button>
                    {hasNotes && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => markCompleted(meeting)}
                        disabled={busy}
                      >
                        {busy ? "Marking..." : "Mark completed"}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Box>
  );
}

// Lists meetings across all engineers. The API is engineer-scoped, so this
// walks the engineer list; the tool is local and small so the fan-out is
// bounded (one GET per engineer, in parallel). Each meeting carries its
// engineer's name so the panel can label it.
async function getOneOnOnesAll() {
  const engineers = await getEngineers({});
  const active = (Array.isArray(engineers) ? engineers : []).filter(
    (engineer) => !engineer.archived,
  );
  const lists = await Promise.all(
    active.map((engineer) =>
      getOneOnOnes(engineer.id)
        .then((meetings) =>
          (Array.isArray(meetings) ? meetings : []).map((meeting) => ({
            ...meeting,
            engineerName: engineer.name,
          })),
        )
        .catch(() => []),
    ),
  );
  return lists.flat();
}

export default OverdueOneOnOnePrompt;
