import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { CalendarClock } from "lucide-react";

import { useAuth } from "../context/useAuth.js";
import { useToast } from "./Toast.jsx";
import { getOneOnOnes, updateOneOnOne } from "../api/performanceApi.js";
import { todayStr } from "../utils/dates.js";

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

// OverdueOneOnOnePrompt surfaces, once per session on entering the tool, any
// scheduled 1:1 whose date has passed. The manager can mark it completed
// directly (only offered when the meeting has notes), go fill in the notes
// first, or be reminded again next session.
function OverdueOneOnOnePrompt() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [pending, setPending] = useState([]);
  const [index, setIndex] = useState(0);
  const [checked, setChecked] = useState(false);
  const [completing, setCompleting] = useState(false);

  const isManager = user?.role === "manager";

  useEffect(() => {
    if (!isManager) {
      return;
    }
    let cancelled = false;
    (async () => {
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
        // Non-critical: the tool stays usable when the prompt cannot load.
      } finally {
        if (!cancelled) {
          setChecked(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isManager]);

  const current = pending[index] || null;
  const hasNotes = current ? meetingHasNotes(current) : false;

  async function markCompleted() {
    if (!current) {
      return;
    }
    try {
      setCompleting(true);
      await updateOneOnOne(current.id, { ...current, status: "completed" });
      showToast(`1:1 from ${current.meetingDate} marked completed`);
      advance();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setCompleting(false);
    }
  }

  function advance() {
    setIndex((current) => current + 1);
  }

  function enterNotes() {
    if (!current) {
      return;
    }
    navigate(`/engineers/${current.engineerId}?tab=one-on-ones`);
  }

  function remindLater() {
    advance();
  }

  if (!checked || !isManager || !current) {
    return null;
  }

  const remaining = pending.length - index;

  return (
    <Dialog
      open
      maxWidth="xs"
      fullWidth
      aria-labelledby="overdue-1on1-title"
    >
      <DialogTitle id="overdue-1on1-title">
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CalendarClock size={18} />
          {`1:1 on ${current.meetingDate} has passed`}
        </Box>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {hasNotes
            ? "This meeting has notes recorded. Mark it completed, or review the notes first."
            : "This meeting has no notes recorded. Enter notes so the conversation is captured, or be reminded next time."}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
          {remaining > 1 ? `${remaining} overdue 1:1s need a decision.` : null}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={remindLater}>Remind me later</Button>
        <Button
          onClick={() => enterNotes()}
          disabled={completing}
        >
          Enter notes
        </Button>
        {hasNotes && (
          <Button
            variant="contained"
            onClick={markCompleted}
            disabled={completing}
          >
            {completing ? "Marking..." : "Mark completed"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

// Lists meetings across all engineers. The API is engineer-scoped, so this
// walks the engineer list; the tool is local and small so the fan-out is
// bounded (one GET per engineer, in parallel).
async function getOneOnOnesAll() {
  const { getEngineers } = await import("../api/performanceApi.js");
  const engineers = await getEngineers({});
  const lists = await Promise.all(
    (Array.isArray(engineers) ? engineers : [])
      .filter((engineer) => !engineer.archived)
      .map((engineer) =>
        getOneOnOnes(engineer.id).catch(() => []),
      ),
  );
  return lists.flat();
}

export default OverdueOneOnOnePrompt;
