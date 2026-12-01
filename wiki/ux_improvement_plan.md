# UX Improvement Roadmap — Engineering Manager OS

Prepared from a Senior UX Designer review of the current frontend (`frontend/src/`).
Focus areas per the design brief: **cleaner workflow, elements that flow and slide in/out of view, minimal scrolling, and prevention of information overload.**

---

## 1. Current-State Review

### What already works well

- **"Today" triage strip** ([Dashboard.jsx:324-347](../frontend/src/components/Dashboard.jsx)) — a strong pattern: three count chips that jump to their panels. This is the right mental model (triage → drill in) and should be the seed of the future dashboard.
- **Collapsed-by-default secondary panels** ([Dashboard.jsx:383-414](../frontend/src/components/Dashboard.jsx)) — Goal Status, Evidence Recency, and Review-Cycle Readiness are `<details>` cards with counts, so the default view is scannable, not exhaustive.
- **Tabbed engineer profile** ([EngineerProfilePage.jsx:581-600](../frontend/src/pages/EngineerProfilePage.jsx)) — 10 concerns are correctly partitioned into tabs instead of one mega-page.
- **Parallel initial load + skeleton placeholders** — panels pop in together rather than waterfalling; skeletons manage perceived performance.
- **Dialogs for destructive actions** (Archive, ConfirmDialog) keep the page context intact.

### Key problems (ranked by impact)

| # | Problem | Where | User impact |
|---|---------|-------|-------------|
| 1 | **Capture forms buried at the bottom of the dashboard.** AddEngineerForm + AddNoteForm sit below seven read panels; the primary write action requires a full-page scroll past everything else. | [Dashboard.jsx:440-449](../frontend/src/components/Dashboard.jsx) | Highest-frequency task (logging evidence) is the least discoverable; page length grows every release. |
| 2 | **Controls disconnected from what they control.** EngineerFilter and note search sit mid-page, above Metrics and forms, but only affect the NotesTable at the very bottom — far from the results they filter. | [Dashboard.jsx:418-438](../frontend/src/components/Dashboard.jsx) | Broken cause-and-effect proximity; users re-scroll to verify a filter took effect. |
| 3 | **Evidence tab is a vertical stack of three harvest panels + form + table.** Jira, GitHub, GitLab harvest, AddNoteForm, and NotesTable all render as stacked full-width cards — likely the longest scroll in the product. | [EngineerProfilePage.jsx:651-700](../frontend/src/pages/EngineerProfilePage.jsx) | Information overload at exactly the moment a manager is preparing a review. |
| 4 | **No motion language.** Panels appear/disappear, tabs hard-swap, `<details>` elements snap open, dialogs fade only by MUI default. Nothing "slides in and out of view." | throughout | Abrupt context switches add cognitive load; the product feels like a form app, not a workspace. |
| 5 | **Oversized navigation.** A 240px permanent drawer holds two links. | [AppShell.jsx:26,145-157](../frontend/src/components/AppShell.jsx) | ~240px of horizontal space permanently spent on 2 items; the app's own workflow (evidence tables, harvest grids) is horizontally constrained. |
| 6 | **Edit-note pattern is a teleport.** Editing scrolls the whole window to top and shows the form in place. | [EngineerProfilePage.jsx:160-167](../frontend/src/pages/EngineerProfilePage.jsx) | User loses their place in the table; no sense of layering. |
| 7 | **Settings page is one long stack** of theme, storage, 5 integration cards, AI providers, review periods. | [SettingsPage.jsx](../frontend/src/pages/SettingsPage.jsx) | Every visit to fix one integration requires scrolling past everything. |
| 8 | **Cognitive repetition.** Every dashboard panel repeats the same summary-strip + filter-selects + list structure; each adds ~100px before its content. | index.css `.goal-status-*`, `.evidence-recency-*`, `.review-readiness-*` | Diminishing returns: the summaries are useful in one panel, noise in three. |
| 9 | Minor polish debt: `1ps solid` typo in `.notes-table`, duplicated settings CSS blocks, `h1` fixed at 32px, no sticky section headers. | [index.css:177,522-596](../frontend/src/index.css) | Erodes perceived quality; duplication slows future redesigns. |

---

## 2. Design principles for this product

1. **Triage first, detail on demand.** The first screen answers "what needs me today?" — everything else is one click away.
2. **Write actions are overlays, not destinations.** Capture forms open over the surface that motivated them, then get out of the way.
3. **Motion = orientation.** Every transition answers "where did this come from / where did it go?" (slide from the edge of its trigger, not random fades).
4. **One scroll per intent.** A user's intent (triage, review prep, capture) should complete within roughly one viewport.
5. **Progressive disclosure with honest counts.** Collapsed elements always carry a live count and color state so hiding data never means losing awareness.

---

## 3. Phased Roadmap

### Phase 1 — Flow & Capture (quick wins, low risk, high daily impact) → ~1 week

*No new backend calls; pure component re-arrangement.*

1. **Move capture to a slide-in drawer.**
   - Replace the always-rendered `forms-container` with a **right-side slide-over drawer** (`Drawer anchor="right"`, MUI) containing AddEngineerForm / AddNoteForm.
   - Entry points: a persistent **"+ Log Evidence" button** in the app bar, and a contextual CTA in the NotesTable header ("Log evidence for {engineer}").
   - On edit of an existing note, open the same drawer **pre-filled**, replacing the scroll-to-top pattern.
   - Benefit: the dashboard loses its two tallest blocks (~600px of scroll height) and read/write are no longer separated by a full page.
2. **Co-locate filters with their results.**
   - Merge EngineerFilter + search + "Showing X of Y" into a single **toolbar row directly above NotesTable**.
   - Keep a slim engineer selector in the page header for cross-panel context (it can remain a state owner; render it once).
3. **Sticky section anchors.**
   - Make the "Today" strip sticky under the app bar (it is already the triage summary; keep it usable while scrolled).
4. **Polish debt:** fix the `1ps solid` typo, de-duplicate the two settings CSS blocks, remove the dead commented rule.
5. **Tab state hygiene:** persist the profile page's active tab in the URL (partially done via `?tab=`) and on the dashboard collapse state so reloads return to where the user was.

*Acceptance:* logging a note is reachable from any scroll position; dashboard vertical height reduced by ~40%; no functional regressions in note create/edit/delete.

---

### Phase 2 — Motion System (the "slide in and out" layer) → ~1 week

Establish one motion vocabulary before restructuring layouts.

1. **Adopt a single transition library and tokens.**
   - Recommend **Framer Motion** (already React-idiomatic) or MUI's `<Collapse>/<Slide>/<Grow>`.
   - Define tokens in `index.css`: `--motion-fast: 160ms`, `--motion-standard: 240ms`, easing `cubic-bezier(0.2, 0, 0, 1)`.
2. **Apply the vocabulary consistently:**
   - Slide-over drawers: slide from right (`Slide`).
   - Collapsible panels: height-animated open/close (`Collapse` replacing native `<details>`, keeping count badges).
   - Tab content on the profile page: horizontal `Slide` matching tab direction (left/right based on index delta) — content appears to flow between tabs rather than blink.
   - Panel mount/unmount on dashboard filter changes: 160ms `Grow`/`Fade`.
   - Toast: existing pattern, align duration/easing with tokens.
3. **Hover/press micro-feedback** on today-chips, panel rows, harvest cards (2–4px lift or border accent, 100ms).
4. **Respect `prefers-reduced-motion`** — define once in CSS (`@media (prefers-reduced-motion: reduce)`) and honor it in the JS transitions.
5. **Skeleton → content cross-fade** (no jump) when initial loading completes.

*Acceptance:* every state change has a consistent, purposeful motion; reduced-motion users get instant switches; no layout shift (CLS) introduced by animations.

---

### Phase 3 — Dashboard Restructure (triage-first) → ~2 weeks

1. **Promote the triage strip into the layout's spine.**
   - The three chips become **live filters/toggles**, not just scroll targets: clicking "3 high-priority signals" filters the dashboard to just that panel content (or scrolls + highlights), clearing via a second click or a global "Show all."
2. **Convert panel summaries into the panel headers.**
   - Remove the separate summary-strip blocks inside Needs Attention / Overdue Follow-Ups / Goal Status; the aged/priority counts become compact header chips inside each collapsible. Saves ~3 × 80px of vertical space and removes visual repetition.
3. **Single-column, full-width read panels; two-column only for short ones.** The current auto-fit two-column grid (`minmax(460px,1fr)`) produces awkward widths; constrain two-column mode to the 1:1s/follow-ups pair and let other panels span full width with better use of the freed drawer space.
4. **Shrink the navigation.**
   - Replace the 240px drawer with a **64px icon rail** (tooltip labels, expandable on demand or on mobile). Two nav items don't justify the current footprint; review-prep tables gain that width back.
5. **Command palette (stretch):** Ctrl/Cmd+K to jump to an engineer, open capture, or start 1:1 prep — the escape hatch that keeps the surface minimal as features grow.

*Acceptance:* default dashboard fits in ~1.5 viewports; triage chip click-to-context time < 1 screen; nav rail frees ≥160px content width at 1440px.

---

### Phase 4 — Engineer Profile: Review-Prep Mode → ~2 weeks

1. **Evidence tab stepper.** The three harvest panels (Jira, GitHub, GitLab) become a **compact horizontal stepper/toggle row** — one provider expanded at a time, others collapsed to one-line summaries ("Jira · 14 tickets · 3 selected"). This removes the tab's dominant scroll while keeping cross-provider comparison one click away.
2. **1:1 prep in a slide-over.** OneOnOnePrepPanel (generate brief + suggested questions) becomes a **right-side slide-over launched from each scheduled meeting card** in the 1:1s tab, so the meeting history stays visible while prepping — matching the capture-drawer pattern from Phase 1.
3. **Overview tab density.** Career Goal, Profile Summary, Manager Focus, and Metrics become a single 2-column grid with a compact 4-stat row replacing the full Metrics component here (full metrics remain on the dashboard).
4. **Edit-in-place refinement.** With capture already in a drawer (Phase 1), remove `window.scrollTo` teleporting entirely; edits open the drawer anchored to the triggering row.
5. **Onboarding summary card** (career direction / preferred feedback) becomes an inline info tip in the 1:1 prep drawer rather than a separate card above the meeting list.

*Acceptance:* evidence tab fits in ~1.5 viewports with harvest collapsed; 1:1 prep launchable from the meeting list without losing context.

---

### Phase 5 — Settings & Cross-Cutting Polish → ~1 week

1. **Settings sub-navigation.** Split the page into tab groups: *Integrations · AI Providers · Review Periods · Storage · Appearance*. Each is short and focused.
2. **Component-level consistency pass:** one shared `Panel` (header/summary/count/body/collapsible behavior), one shared filter-select row, one shared status-pill palette. This directly removes the `.overdue-*`, `.goal-status-*`, `.evidence-recency-*`, `.review-readiness-*` CSS duplication.
3. **Empty states upgrade:** each panel's empty message becomes actionable ("No overdue follow-ups — nothing needs attention today," with a one-click link to log the next 1:1).
4. **Responsive audit:** verify icon rail (Phase 3), drawers, and steppers at 1280 / 1440 / 1920 widths and tablet portrait.

*Acceptance:* any settings task reachable within its own short tab; CSS blocks for the four dashboard panels consolidated.

---

## 4. Sequencing summary

| Phase | Theme | Duration | Risk | User-visible payoff |
|-------|-------|----------|------|---------------------|
| 1 | Flow & capture | ~1 wk | Low | Immediate: capture always reachable, less scrolling |
| 2 | Motion system | ~1 wk | Low | The "slide in/out" feel across the product |
| 3 | Dashboard triage-first | ~2 wk | Medium | Information overload resolved |
| 4 | Profile review-prep mode | ~2 wk | Medium | Review prep within one viewport |
| 5 | Settings & polish | ~1 wk | Low | Consistency, maintainability |

Phases 1–2 are safe to start immediately and independently. Phase 3 should precede Phase 4 (they share the drawer/panel primitives built in 1–2).

## 5. Suggested measurement

- Time-to-first-capture (log a note from a cold dashboard load).
- Scroll depth p75 on dashboard and profile pages (telemetry or quick manual sampling).
- Prep-time proxy: clicks from "open 1:1" to seeing the prep brief.
- Self-reported cognitive-load check after Phases 3–4 (5-point single question in-app).
