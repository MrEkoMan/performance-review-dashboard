# Engineering Manager OS Roadmap

## Vision

Evolve the application from a performance-evidence tracker into a local-first Engineering Manager operating system.

The platform should help an Engineering Manager:

* Prepare for and conduct effective 1:1s.
* Track goals, development plans, and follow-up items.
* Capture accomplishments, recognition, coaching themes, and operational contributions.
* Identify areas requiring attention before they become performance concerns.
* Prepare evidence-based performance reviews and promotion cases.
* Reduce reliance on memory and fragmented notes.
* Use AI to synthesize collected evidence without inventing unsupported conclusions.

The system should remain API-first, locally runnable, and designed to support future integrations with engineering and collaboration tools.

---

# Phase 2: Engineering Manager OS

## 1. Engineer Profiles

Each engineer should have a dedicated workspace containing:

* Name, role, level, and team.
* Review cycle.
* Career aspirations.
* Development plan.
* Skills and areas of interest.
* Performance evidence.
* Recognition history.
* Coaching and growth themes.
* Open follow-ups.
* Goals.
* 1:1 history.
* Projects and operational contributions.
* Review history.

### Desired Outcomes

* Provide a single source of truth for each engineer.
* Make 1:1 and review preparation faster.
* Present performance evidence in both tabular and chronological formats.

---

## 2. Goals and Development Plans

Create structured goals linked to individual engineers.

### Goal Fields

* Title.
* Description.
* Goal type.
* Status.
* Priority.
* Start date.
* Target date.
* Completion date.
* Progress percentage.
* Success criteria.
* Manager notes.
* Engineer notes.
* Review cycle.

### Goal Types

* Delivery.
* Technical growth.
* Leadership.
* Communication.
* Operational excellence.
* Mentoring.
* Career development.
* Stretch assignment.

### Desired Outcomes

* Track forward-looking development instead of only historical evidence.
* Surface goals that are overdue, blocked, or at risk.
* Connect completed goals to performance reviews.

---

## 3. 1:1 Management

Add recurring 1:1 records linked to each engineer.

### 1:1 Fields

* Meeting date.
* Wins.
* Challenges.
* Career discussion.
* Feedback.
* Manager topics.
* Engineer topics.
* Action items.
* Follow-up date.
* Private manager notes.
* Shared notes.
* Meeting status.

### Desired Outcomes

* Preserve continuity between conversations.
* Track recurring themes.
* Prevent action items from being forgotten.
* Provide context for coaching and career development.

---

## 4. Follow-Up Management

Treat follow-ups as structured action items rather than only a boolean flag.

### Follow-Up Fields

* Engineer.
* Source record.
* Description.
* Owner.
* Due date.
* Status.
* Priority.
* Completion date.
* Notes.

### Desired Outcomes

* Surface overdue actions.
* Show outstanding commitments by engineer.
* Provide a manager-focused “Needs Attention” dashboard.

---

## 5. Recognition

Add recognition as a first-class entity.

### Recognition Sources

* Manager.
* Peer.
* Product.
* Customer.
* Leadership.
* Cross-functional stakeholder.
* External partner.

### Recognition Categories

* Business impact.
* Technical excellence.
* Operational excellence.
* Mentoring.
* Collaboration.
* Leadership.
* Innovation.
* Customer focus.

### Desired Outcomes

* Prevent positive feedback from being lost in email or chat.
* Ensure reviews include balanced evidence.
* Identify recurring strengths and organizational influence.

---

## 6. Engineer Timeline

Provide a chronological view of:

* Performance notes.
* Recognition.
* Goals.
* Goal progress.
* 1:1 meetings.
* Incidents.
* Project milestones.
* Coaching conversations.
* Promotions and role changes.
* Review outcomes.

### Desired Outcomes

* Make review preparation easier than scanning individual tables.
* Show growth and impact over time.
* Provide context around related events.

---

## 7. Dashboard Intelligence

Transform the dashboard from a record repository into an action-oriented workspace.

### Suggested Widgets

* Open follow-ups.
* Overdue follow-ups.
* Engineers without recent evidence.
* Upcoming 1:1s.
* Overdue goals.
* Goals at risk.
* Recent recognition.
* Growth areas requiring follow-up.
* Review cycles approaching completion.
* Engineers with increasing scope.
* Engineers who may be ready for additional responsibility.

### Desired Outcomes

The dashboard should answer:

* Who needs attention?
* What commitments are overdue?
* Who has not received recent feedback or recognition?
* What should I prepare before my next 1:1?
* Which engineers are demonstrating expanded scope?

---

## 8. Review Management

Add structured review periods and review records.

### Review Fields

* Engineer.
* Review cycle.
* Review type.
* Status.
* Performance summary.
* Major accomplishments.
* Strengths.
* Growth opportunities.
* Goal outcomes.
* Scope and responsibility changes.
* Manager recommendation.
* Calibration notes.
* Final rating.
* Submission date.

### Review Types

* Quarterly check-in.
* Mid-year review.
* Annual review.
* Promotion review.
* Performance improvement review.

### Desired Outcomes

* Build reviews continuously rather than at the deadline.
* Link every conclusion to supporting evidence.
* Preserve previous review history.

---

## 9. Promotion Readiness

Track promotion readiness without reducing it to a single unsupported score.

### Promotion Evidence

* Demonstrated next-level scope.
* Sustained impact.
* Technical leadership.
* Organizational influence.
* Mentoring.
* Operational ownership.
* Cross-team collaboration.
* Stakeholder feedback.
* Repeated performance over time.

### Desired Outcomes

* Create evidence-based promotion discussions.
* Identify missing evidence early.
* Generate promotion packets from verified records.

---

# Integrations

## Initial Integrations

Add locally configured integrations for:

* GitHub.
* Jira.
* Slack.
* Microsoft Teams.

Credentials should be encrypted before being stored in SQLite.

### GitHub

Potential capabilities:

* Pull request activity.
* Review activity.
* Repository contributions.
* Issue participation.
* Release activity.
* Team and repository ownership.

### Jira

Potential capabilities:

* Assigned work.
* Completed work.
* Delivery trends.
* Initiative participation.
* Cycle-time context.
* Blocked or overdue work.

### Slack

Potential capabilities:

* Import selected recognition messages.
* Capture manually selected feedback.
* Link discussion references to performance evidence.
* Avoid indiscriminate collection of private conversations.

### Microsoft Teams

Potential capabilities:

* Import selected recognition or feedback.
* Link meeting references.
* Support webhook or Microsoft Graph integration.
* Avoid broad surveillance or automatic employee scoring.

### Integration Principles

* Require explicit user configuration.
* Use least-privilege credentials.
* Store credentials encrypted.
* Make integrations optional.
* Allow credentials to be revoked.
* Provide connection tests.
* Show the last successful synchronization.
* Never infer performance solely from activity volume.
* Avoid treating commits, messages, or ticket counts as direct measures of productivity.

---

# AI Capabilities

## AI Design Principles

AI output must be:

* Grounded in stored evidence.
* Traceable to source records.
* Clearly identified as generated content.
* Reviewable and editable by the manager.
* Balanced across accomplishments and growth areas.
* Protected from unsupported conclusions.
* Designed to assist judgment, not replace it.

AI should not:

* Invent accomplishments.
* Infer sensitive personal characteristics.
* diagnose health, burnout, or motivation.
* rank engineers based only on activity counts.
* make autonomous employment decisions.
* generate final ratings without manager review.

---

## 1. Evidence Summaries

Example requests:

* Summarize this engineer’s quarter.
* Summarize the current review cycle.
* Identify the strongest examples of business impact.
* Summarize operational contributions.
* Identify recurring coaching themes.
* Show evidence of increased scope.

The response should link each statement to supporting records.

---

## 2. Performance Review Drafting

Generate editable drafts containing:

* Overall performance summary.
* Major accomplishments.
* Technical contributions.
* Business impact.
* Operational excellence.
* Team contribution.
* Recognition.
* Growth opportunities.
* Goal outcomes.
* Suggested focus areas for the next cycle.

Each section should cite the underlying evidence used.

---

## 3. Promotion Packet Drafting

Generate a draft promotion narrative based on:

* Sustained performance.
* Demonstrated next-level behaviors.
* Scope and complexity.
* Cross-team influence.
* Mentoring.
* Technical leadership.
* Operational ownership.
* Stakeholder recognition.

The system should also identify evidence gaps.

Example:

> Strong evidence exists for technical leadership and operational ownership. Additional evidence may be needed for sustained cross-team influence.

---

## 4. 1:1 Preparation

Before a 1:1, generate:

* Recent accomplishments.
* Open follow-ups.
* Goals requiring discussion.
* Previous action items.
* Recent recognition.
* Recurring topics.
* Suggested questions.

Example questions:

* What progress has been made on the architecture leadership goal?
* Is the current on-call workload sustainable?
* What additional support would help complete the current initiative?
* Which recent work felt most meaningful?

---

## 5. Coaching Support

Use documented patterns to suggest coaching prompts.

Examples:

* Several notes mention delegation challenges.
* Stakeholder communication has appeared in multiple growth discussions.
* The engineer has repeatedly expressed interest in architecture work.
* Follow-up actions have remained open across several 1:1s.

Suggestions must remain advisory and evidence-based.

---

## 6. Recognition Assistance

Identify positive contributions that may deserve recognition.

Examples:

* Repeated mentoring contributions.
* Incident leadership.
* Cross-team support.
* Reliability improvements.
* Successful completion of a stretch assignment.

The manager should approve any recognition before it is shared.

---

## 7. Evidence Gap Analysis

Help identify where review conclusions lack sufficient supporting evidence.

Examples:

* No recent evidence exists for collaboration.
* The review contains a technical leadership claim but no linked examples.
* Most evidence comes from one project.
* No stakeholder feedback has been recorded.
* Growth feedback has not been followed by documented progress.

---

## 8. Natural-Language Queries

Allow managers to ask questions such as:

* What were this engineer’s most impactful accomplishments?
* What follow-ups remain open?
* What evidence supports promotion readiness?
* What themes have appeared in recent 1:1s?
* Who has not received recognition recently?
* Which goals are at risk?
* What changed since the last review?

---

# AI Architecture

## Recommended Approach

Use retrieval-augmented generation rather than training a model on employee records.

### Flow

1. The user selects an engineer, review cycle, or question.
2. The application retrieves relevant records from SQLite.
3. Records are converted into a structured evidence package.
4. The package is sent to the configured model.
5. The model produces a draft with source references.
6. The manager reviews and edits the result.
7. Generated content is not saved as final review content until explicitly approved.

### Benefits

* Better traceability.
* Lower hallucination risk.
* Easier deletion and correction.
* No requirement to fine-tune a model on sensitive records.
* Supports local or hosted language models.

---

# Privacy and Security

Performance information and integration credentials are sensitive.

## Requirements

* Keep the application local by default.
* Encrypt integration credentials before storing them.
* Keep encryption keys outside SQLite.
* Do not commit databases, credentials, or encryption keys to source control.
* Add `.env` and database files to `.gitignore`.
* Use least-privilege integration tokens.
* Support credential removal and rotation.
* Avoid broad collection of private messages.
* Provide clear data-retention controls.
* Require explicit manager review before saving AI-generated review content.
* Maintain an audit trail for generated summaries and review changes.

---

# Suggested Delivery Sequence

Phases 2A and 2B are implemented. Phase 2C is implemented apart from Slack
recognition import, Microsoft Teams integration, and synchronization
history. Phase 2D is partially implemented (AI insights and 1:1 preparation
with local-model support); review drafting, promotion packets, evidence gap
analysis, and natural-language querying remain. Phase 3 (UX optimization) is
planned and sequenced in the Implementation Plan above; it interleaves with
the remaining 2C/2D work where the plan notes say so.

## Phase 2A: Manager Workflow

1. Engineer profiles.
2. Goals.
3. 1:1 history.
4. Structured follow-ups.
5. Recognition.
6. Timeline view.

## Phase 2B: Operational Dashboard

1. Needs Attention panel.
2. Upcoming 1:1s.
3. Overdue follow-ups.
4. Goal status.
5. Evidence recency.
6. Review-cycle readiness.

## Phase 2C: Integrations

1. Integration settings.
2. Encrypted credential storage.
3. Connection tests.
4. GitHub import.
5. Jira import.
6. Slack recognition import.
7. Microsoft Teams integration.
8. Synchronization history.

## Phase 2D: AI Assistance

1. Evidence summaries.
2. 1:1 preparation.
3. Quarterly summaries.
4. Review drafting.
5. Evidence gap analysis.
6. Promotion packet drafting.
7. Natural-language querying.
8. Local-model support.

---

# Phase 3: UX Audit and Workflow Optimization

An end-to-end UX audit (2026-11-24) assessed the tool against the three loops
it actually serves:

1. **Daily/triage loop** (2–5 min): "What needs my attention today?" — scan
   the dashboard, act or defer.
2. **Capture loop** (throughout the week): record evidence as it happens —
   friction here directly causes lost evidence.
3. **Preparation loop** (weekly/biweekly): prep 1:1s; semiannually, prepare
   reviews.

Every work item below is scored against those loops. Effort scale:
S < 1 day, M = 1–3 days, L = 1–2 weeks.

## Findings

### A. The dashboard is a filing cabinet, not a workspace (High impact — triage loop)

* The dashboard stacks six full panels vertically (Needs Attention, Upcoming
  1:1s, Overdue Follow-ups, Goal Status, Evidence Recency, Review Readiness),
  then the engineer filter, search, two always-expanded forms, and the notes
  table — roughly three screens of scrolling with no prioritized anchor.
* Each panel filters separately; the manager mentally merges six lists to
  answer "who needs attention?" Needs Attention already computes this
  (severity-ranked, cross-source) but is only the first scroll item among
  peers.
* The two always-open forms occupy prime space on the busiest page; the data
  the manager scans constantly sits below them.
* Metrics (total notes, category counts) are vanity metrics — no trend, no
  comparison, no action.
* Seven API calls fire on mount sequentially; first paint of the panels is
  slower than it needs to be.

### B. Capture friction is the biggest threat to data quality (High impact — capture loop)

* Eleven flows use `window.confirm`, including trivially reversible ones
  (toggling an addressed topic, removing a prep brief). Native dialogs feel
  hostile and do not match the themed UI.
* Success is invisible: zero toasts anywhere — only errors render. Silence
  after save invites double-entry and distrust.
* Note category defaults to "Business Impact", biasing every lazy capture.
* No quick-capture from anywhere; evidence entry requires being on the
  dashboard or profile page.

### C. The 1:1 workflow is split across three disconnected places (High impact — prep loop)

A 1:1 currently touches the dashboard's Upcoming 1:1s panel, the profile's
1:1 history panel, the prep brief panel, and the follow-ups tab. The manager
context-switches mid-conversation. The prep loop needs one screen containing:
who is being met, what happened since last time, open topics from last time,
questions to ask, and what to commit to. All the pieces exist (prep briefs,
topic addressed-toggles, record-as-follow-up); they live in four places.

### D. Engineer profile: ten tabs is a lot of structure for one person (Medium impact)

The tab bar already wraps (scrollable variant fighting it). Development Plan
and Goals are one mental model (plan → goals); AI insights live in their own
tab rather than embedded where they are used.

### E. Settings page is unguided (Low impact, high first-impression)

Integrations, AI providers, review periods, and theme share one page with no
setup sequence. First-run managers must discover that an AI provider unlocks
prep briefs and insights, and integration credentials unlock evidence
harvesting.

### F. Consistency and trust details

* Date handling is inconsistent (`toISOString().slice(0, 10)`,
  `new Date(date + "Z")`) — timezone-fragile; the overdue logic depends on it.
* Accessibility is thin (46 aria attributes across 30 components; icon-only
  buttons sometimes unlabeled; `window.confirm` is screen-reader-hostile).
* Loading states are text-only; inconsistent skeletons cause layout jump.
* No destructive-action undo; confirm-everything is the current compensating
  behavior.

## Implementation Plan

### Phase 3.1 — Friction removal (quick wins, ~1 week)

1. Toast/notification system (MUI Snackbar) for all success paths; replace
   `window.confirm` with a styled ConfirmDialog, keeping confirmation only
   for deletes. (M) — new `Toast.jsx` / `ConfirmDialog.jsx`; touch all
   11 confirm sites.
2. Clickable engineer names in the notes table and dashboard rows; remove
   the select → View Profile two-step. (S)
3. Collapsible "Log evidence" form (dialog on dashboard, inline on profile);
   default category to a neutral value until the summary is typed. (S)
4. Central date-helpers module (`todayStr()`, `parseDay()`); replace ad-hoc
   `toISOString` slicing across the app. (S)

### Phase 3.2 — Dashboard as a triage workspace (~1–2 weeks)

1. "Today" summary strip: counts only, computed from the existing endpoints
   (high-priority signals, upcoming 1:1s this week, overdue follow-ups). (S)
2. Restructure the layout: Needs Attention as the hero panel; Upcoming 1:1s
   and Overdue Follow-ups side by side; Goal Status, Evidence Recency, and
   Review Readiness in a collapsed/secondary row. (M)
3. Replace vanity metrics with actionable ones: notes per engineer vs.
   target cadence, evidence entering the current review cycle, open
   follow-up aging. (M)
4. Single dashboard data loader (parallel `Promise.all` with per-panel
   skeletons). (S)

### Phase 3.3 — The 1:1 meeting workspace (~2 weeks, the flagship)

1. New route `/engineers/:id/one-on-ones/:meetingId` (or dialog) combining:
   the prep brief, prior-meeting topics with addressed toggles and
   record-as-follow-up actions, the current agenda, and post-meeting
   capture. (L)
2. "Prepare" links on the dashboard route straight into it; after-meeting
   state: mark completed, capture outcomes, convert open topics to
   follow-ups in one pass. (M)
3. Record follow-ups directly from unchecked suggested questions in the
   prep brief, not only after adding them to a meeting. (S)
4. Retire the standalone prep panel once the workspace is live; keep the
   1:1 history panel. (S)

### Phase 3.4 — Review-prep mode (aligns with Phase 2D) (~2 weeks)

1. Review-cycle selector as a global context (currently scattered
   per-note/per-goal). (M)
2. "Review pack" view per engineer: timeline, evidence, goals, and
   recognition scoped to the cycle, exportable to Markdown. (L)
3. Evidence-gap surfacing in the pack (categories with no evidence this
   cycle) — pre-work for the Phase 2D AI gap analysis. (M)

### Phase 3.5 — Polish and trust (~1 week)

1. First-run setup checklist on Settings: connect an AI provider → connect
   integrations → set the review period, with completion state.
2. Accessibility sweep: labels, focus states, styled dialogs.
3. Loading skeletons for panels and tables.
4. Profile tab consolidation: merge Development Plan into Goals; embed AI
   insights where they are used.

## Sequencing Notes

* Start with Phase 3.1 plus 3.2 items 1–2: they touch the same files and
  deliver the most visible improvement to the daily loop.
* Phase 3.3 deserves the most design care: the 1:1 is the heartbeat of the
  tool, and the prep brief, topic checkboxes, and follow-up recording were
  all steps toward it.
* Phase 3.4 feeds directly into the remaining Phase 2D AI capabilities
  (review drafting, evidence gap analysis, promotion packets) — the review
  pack is their surface.

---

# Success Criteria

The Engineering Manager OS is successful when it:

* Reduces time required to prepare for 1:1s and reviews.
* Improves the quality and specificity of performance feedback.
* Ensures accomplishments and recognition are not forgotten.
* Surfaces overdue commitments and missing evidence.
* Produces review drafts grounded in verified records.
* Supports managerial judgment without automating employment decisions.
* Remains secure, local-first, and maintainable.
