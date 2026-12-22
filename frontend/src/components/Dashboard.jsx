import { useEffect, useRef, useState } from "react";
import {
    getDashboardAttention,
    getUpcomingOneOnOnes,
    getDashboardFollowUps,
    getDashboardGoals,
    getEvidenceRecency,
    getReviewReadiness,
    getEngineers,
    getNotes,
    deleteNote,
} from "../api/performanceApi";

import EngineerFilter from "./EngineerFilter";
import Metrics from "./Metrics";
import NotesTable from "./NotesTables";
import NeedsAttentionPanel from "./NeedsAttentionPanel";
import UpcomingOneOnOnesPanel from "./UpcomingOneOnOnesPanel";
import OverdueFollowUpsPanel from "./OverdueFollowUpsPanel";
import GoalStatusPanel from "./GoalStatusPanel";
import EvidenceRecencyPanel from "./EvidenceRecencyPanel";
import ReviewReadinessPanel from "./ReviewReadinessPanel";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { useToast } from "./Toast.jsx";
import {
    useCapture,
    useCaptureSaved,
} from "./CaptureDrawer.jsx";
import {
    CollapsePanel,
    FadeIn,
} from "./motion.jsx";

// Lightweight shimmer placeholder shown while the initial dashboard load is
// in flight. Purely visual: no data, no interaction, aria-hidden.
function PanelSkeleton({ lines = 3 }) {
    return (
        <div className="panel-skeleton" aria-hidden="true">
            <div className="panel-skeleton-title" />
            {Array.from({ length: lines }, (_, index) => (
                <div className="panel-skeleton-row" key={index} />
            ))}
        </div>
    );
}

// Scroll a panel section into view (and move keyboard focus to it) when a
// "Today" strip chip is activated.
function scrollToPanel(panelRef) {
    const target = panelRef.current;

    if (!target) {
        return;
    }

    target.scrollIntoView({ behavior: "smooth", block: "start" });
    // Make the wrapper focusable on demand so keyboard users are not left
    // visually behind the smooth scroll.
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
}

// The triage chips are live filters (Phase 3): the focused key selects which
// dashboard panel renders on its own; null shows everything.
const FOCUS_ATTENTION = "attention";
const FOCUS_ONE_ON_ONES = "one-on-ones";
const FOCUS_FOLLOW_UPS = "follow-ups";

function Dashboard() {
    const { showToast } = useToast();
    const { openCapture } = useCapture();
    const [confirmState, setConfirmState] = useState(null);
    const [engineers, setEngineers] = useState([]);
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedEngineer, setSelectedEngineer] = useState(null);
    const [includeArchived, setIncludeArchived] = useState(false);
    const [attentionItems, setAttentionItems] = useState([]);
    const [upcomingOneOnOnes, setUpcomingOneOnOnes] = useState([]);
    const [oneOnOneWindow, setOneOnOneWindow] = useState(14);
    const [dashboardFollowUps, setDashboardFollowUps] = useState([]);
    const [dashboardGoals, setDashboardGoals] = useState([]);
    const [evidenceRecency, setEvidenceRecency] = useState([]);
    const [reviewReadiness, setReviewReadiness] = useState([]);
    const [initialLoading, setInitialLoading] = useState(true);
    // Live triage: which panel (if any) is focused. Clicking a chip focuses
    // its panel; clicking again (or "Show all") clears focus.
    const [focusedPanel, setFocusedPanel] = useState(null);

    // Panel collapse state survives reloads so the dashboard returns to the
    // shape the manager left it in (Phase 1: state persistence). Wrapped in
    // try/catch for private-browsing storage failures.
    function readStoredPanelState(key, fallback = false) {
        try {
            const stored = window.localStorage.getItem(key);
            return stored === null ? fallback : stored === "true";
        } catch {
            return fallback;
        }
    }

    function writeStoredPanelState(key, value) {
        try {
            window.localStorage.setItem(key, String(value));
        } catch {
            // Storage unavailable: the toggle still works, it just does not
            // persist.
        }
    }

    const [goalPanelOpen, setGoalPanelOpen] = useState(
        () => readStoredPanelState("dashboard.panel.goals"),
    );
    const [evidencePanelOpen, setEvidencePanelOpen] = useState(
        () => readStoredPanelState("dashboard.panel.evidenceRecency"),
    );
    const [readinessPanelOpen, setReadinessPanelOpen] = useState(
        () => readStoredPanelState("dashboard.panel.reviewReadiness"),
    );

    // The state keeps the <details> panels controlled across re-renders;
    // localStorage keeps them controlled across reloads.
    const handleGoalPanelToggle = (event) => {
        setGoalPanelOpen(event.target.open);
        writeStoredPanelState("dashboard.panel.goals", event.target.open);
    };
    const handleEvidencePanelToggle = (event) => {
        setEvidencePanelOpen(event.target.open);
        writeStoredPanelState("dashboard.panel.evidenceRecency", event.target.open);
    };
    const handleReadinessPanelToggle = (event) => {
        setReadinessPanelOpen(event.target.open);
        writeStoredPanelState("dashboard.panel.reviewReadiness", event.target.open);
    };

    const attentionRef = useRef(null);
    const oneOnOnesRef = useRef(null);
    const followUpsRef = useRef(null);

    async function loadEngineers(options = {}) {
        try {
            const showArchived = options.includeArchived ?? includeArchived;
            const data = await getEngineers({
                archived: showArchived ? "all" : "",
            });
            setEngineers(data);
        } catch (err) {
            console.error("loadEngineers failed:", err);
            setError(err.message);
        }
    }

    async function loadNotes() {
        try {
            setLoading(true);

            const data = await getNotes(selectedEngineer);

            setNotes(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadNotes failed: err");
            setError(err.message);
            setNotes([]);
        } finally {
            setLoading(false);
        }
    }

    async function loadAttention() {
        try {
            const data = await getDashboardAttention();
            setAttentionItems(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadAttention failed:", err);
            setError(err.message);
        }
    }

    async function loadUpcomingOneOnOnes(days) {
        try {
            const data = await getUpcomingOneOnOnes(days);
            setUpcomingOneOnOnes(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadUpcomingOneOnOnes failed:", err);
            setError(err.message);
        }
    }

    async function loadDashboardFollowUps() {
        try {
            const data = await getDashboardFollowUps();
            setDashboardFollowUps(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadDashboardFollowUps failed:", err);
            setError(err.message);
        }
    }

    async function loadDashboardGoals() {
        try {
            const data = await getDashboardGoals();
            setDashboardGoals(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadDashboardGoals failed:", err);
            setError(err.message);
        }
    }

    async function loadEvidenceRecency() {
        try {
            const data = await getEvidenceRecency();
            setEvidenceRecency(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadEvidenceRecency failed:", err);
            setError(err.message);
        }
    }

    async function loadReviewReadiness() {
        try {
            const data = await getReviewReadiness();
            setReviewReadiness(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("loadReviewReadiness failed:", err);
            setError(err.message);
        }
    }

    async function handleOneOnOneWindowChange(days) {
        setOneOnOneWindow(days);
        await loadUpcomingOneOnOnes(days);
    }

    async function handleDeleteNote(id) {
        setConfirmState({
            title: "Delete note",
            message: "Are you sure you want to delete this note?",
            destructive: true,
            onConfirm: async () => {
                try {
                    await deleteNote(id);
                    await Promise.all([loadNotes(), loadAttention(), loadUpcomingOneOnOnes(oneOnOneWindow)]);
                    showToast("Note deleted");
                } catch (err) {
                    console.error("deleteNote failed:", err);
                    setError(err.message);
                }
            },
        });
    }

    function handleEditNote(note) {
        // Editing opens the shared capture drawer pre-filled; the table row
        // stays in place (no scroll-to-top teleport).
        openCapture({ note });
    }

    // The capture drawer lives outside the page; after any note save or new
    // engineer it re-syncs the reads that depend on notes and engineers.
    useCaptureSaved((payload) => {
        if (payload?.type === "engineer-created") {
            loadEngineers();
            loadAttention();
        } else {
            loadNotes();
            loadAttention();
            loadUpcomingOneOnOnes(oneOnOneWindow);
        }
    });
    useEffect(() => {
        // Initial API synchronization: all seven calls run in parallel so the
        // panels pop in together behind their skeletons instead of
        // waterfalling. Each loader catches its own errors, so Promise.all
        // cannot reject. loadEngineers intentionally closes over the current
        // includeArchived value (false at mount).
        async function loadInitialData() {
            await Promise.all([
                loadEngineers(),
                loadAttention(),
                loadUpcomingOneOnOnes(14),
                loadDashboardFollowUps(),
                loadDashboardGoals(),
                loadEvidenceRecency(),
                loadReviewReadiness(),
            ]);

            setInitialLoading(false);
        }

        loadInitialData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        // Refresh the engineer list when the archived filter toggles so the
        // dropdown can include or exclude departed engineers.
        loadEngineers();
        // loadEngineers intentionally closes over includeArchived.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [includeArchived]);

    useEffect(() => {
        // Refresh the evidence list when the active engineer changes.
        loadNotes();
        // loadNotes intentionally uses the current selectedEngineer value.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedEngineer]);

    const filteredNotes = notes.filter((note) => {
        const searchValue = searchTerm.trim().toLowerCase();

        if (!searchValue) {
            return true;
        }

        return [
            note.engineerName,
            note.category,
            note.summary,
            note.details,
            note.impact,
            note.reviewCycle,
        ].some((value) =>
            String(value ?? "")
                .toLowerCase()
                .includes(searchValue)
        );
    });

    const highPrioritySignals = attentionItems.filter(
        (item) => item.severity === "high"
    ).length;

    // Chip activation: clicking an already-focused chip clears focus (and
    // does not scroll); focusing a new chip scrolls to the panel after the
    // filter swap, so the context lands in view.
    function handleChipClick(panelKey, panelRef) {
        if (focusedPanel === panelKey) {
            setFocusedPanel(null);
            return;
        }

        setFocusedPanel(panelKey);
        // The panel renders alone after the state update; scroll once it is
        // mounted. requestAnimationFrame defers past the re-render.
        requestAnimationFrame(() => scrollToPanel(panelRef));
    }

    return (
        <div className="dashboard-header">
            <ConfirmDialog
                open={Boolean(confirmState)}
                title={confirmState?.title}
                message={confirmState?.message}
                destructive={confirmState?.destructive}
                onCancel={() => setConfirmState(null)}
                onConfirm={() => {
                    confirmState?.onConfirm?.();
                    setConfirmState(null);
                }}
            />
            <div>
                <h1>Engineer Manager Dashboard</h1>
                <p>Track performance evidence through the review cycle.</p>
            </div>

            {error && <div className="error">Error: {error}</div>}

            {/* Triage summary strip: counts are derived from already-loaded
                panel data, so no extra API calls happen here. Each chip is a
                live filter (Phase 3): clicking focuses that panel on its own;
                the focused chip is highlighted and clicking again — or "Show
                all" — returns to the full dashboard. */}
            {initialLoading ? (
                <div className="today-strip" aria-hidden="true">
                    <div className="today-chip today-chip-skeleton" />
                    <div className="today-chip today-chip-skeleton" />
                    <div className="today-chip today-chip-skeleton" />
                </div>
            ) : (
                <div className="today-strip">
                    <button
                        type="button"
                        className={`today-chip today-chip-attention micro-lift${focusedPanel === FOCUS_ATTENTION ? " today-chip-active" : ""}`}
                        aria-pressed={focusedPanel === FOCUS_ATTENTION}
                        onClick={() => handleChipClick(FOCUS_ATTENTION, attentionRef)}
                    >
                        <strong>{highPrioritySignals}</strong> high-priority signals
                    </button>
                    <button
                        type="button"
                        className={`today-chip today-chip-one-on-ones micro-lift${focusedPanel === FOCUS_ONE_ON_ONES ? " today-chip-active" : ""}`}
                        aria-pressed={focusedPanel === FOCUS_ONE_ON_ONES}
                        onClick={() => handleChipClick(FOCUS_ONE_ON_ONES, oneOnOnesRef)}
                    >
                        <strong>{upcomingOneOnOnes.length}</strong> upcoming 1:1s ({oneOnOneWindow}d)
                    </button>
                    <button
                        type="button"
                        className={`today-chip today-chip-follow-ups micro-lift${focusedPanel === FOCUS_FOLLOW_UPS ? " today-chip-active" : ""}`}
                        aria-pressed={focusedPanel === FOCUS_FOLLOW_UPS}
                        onClick={() => handleChipClick(FOCUS_FOLLOW_UPS, followUpsRef)}
                    >
                        <strong>{dashboardFollowUps.length}</strong> overdue follow-ups
                    </button>
                    {focusedPanel && (
                        <button
                            type="button"
                            className="today-chip today-chip-clear"
                            onClick={() => setFocusedPanel(null)}
                        >
                            Show all
                        </button>
                    )}
                </div>
            )}

            {initialLoading ? (
                <FadeIn>
                    <>
                        <PanelSkeleton lines={3} />

                        <div className="dashboard-two-col">
                            <PanelSkeleton lines={2} />
                            <PanelSkeleton lines={2} />
                        </div>

                        <PanelSkeleton lines={1} />
                    </>
                </FadeIn>
            ) : (
                <FadeIn>
                    {/* Live triage (Phase 3): when a chip is focused only that
                        panel renders; otherwise the full stack. */}
                    {focusedPanel === FOCUS_ATTENTION && (
                        <div ref={attentionRef}>
                            <NeedsAttentionPanel items={attentionItems} />
                        </div>
                    )}

                    {focusedPanel === FOCUS_ONE_ON_ONES && (
                        <div ref={oneOnOnesRef} className="dashboard-panel-anchor">
                            <UpcomingOneOnOnesPanel
                                meetings={upcomingOneOnOnes}
                                windowDays={oneOnOneWindow}
                                onWindowChange={handleOneOnOneWindowChange}
                            />
                        </div>
                    )}

                    {focusedPanel === FOCUS_FOLLOW_UPS && (
                        <div ref={followUpsRef} className="dashboard-panel-anchor">
                            <OverdueFollowUpsPanel followUps={dashboardFollowUps} />
                        </div>
                    )}

                    {!focusedPanel && (
                        <>
                            <div ref={attentionRef}>
                                <NeedsAttentionPanel items={attentionItems} />
                            </div>

                            <div className="dashboard-two-col">
                                <div ref={oneOnOnesRef} className="dashboard-panel-anchor">
                                    <UpcomingOneOnOnesPanel
                                        meetings={upcomingOneOnOnes}
                                        windowDays={oneOnOneWindow}
                                        onWindowChange={handleOneOnOneWindowChange}
                                    />
                                </div>

                                <div ref={followUpsRef} className="dashboard-panel-anchor">
                                    <OverdueFollowUpsPanel followUps={dashboardFollowUps} />
                                </div>
                            </div>
                        </>
                    )}

                    {/* Secondary panels are collapsed by default; the manager
                        expands the ones they want to review. Counts come from
                        the already-loaded data. Expanded state persists across
                        reloads via localStorage, and open/close is
                        height-animated (Phase 2 motion system). */}
                    <CollapsePanel
                        title="Goal Status"
                        count={dashboardGoals.length}
                        open={goalPanelOpen}
                        onToggle={handleGoalPanelToggle}
                    >
                        <GoalStatusPanel goals={dashboardGoals} />
                    </CollapsePanel>

                    <CollapsePanel
                        title="Evidence Recency"
                        count={evidenceRecency.length}
                        open={evidencePanelOpen}
                        onToggle={handleEvidencePanelToggle}
                    >
                        <EvidenceRecencyPanel engineers={evidenceRecency} />
                    </CollapsePanel>

                    <CollapsePanel
                        title="Review-Cycle Readiness"
                        count={reviewReadiness.length}
                        open={readinessPanelOpen}
                        onToggle={handleReadinessPanelToggle}
                    >
                        <ReviewReadinessPanel items={reviewReadiness} />
                    </CollapsePanel>
                </FadeIn>
            )}

            <Metrics notes={filteredNotes} />

            {/* Filter/search toolbar sits directly above the evidence table it
                controls (Phase 1: cause and effect stay on one screen). The
                Metrics row above it is global, not engineer-filtered. */}
            <EngineerFilter
                engineers={engineers}
                selectedEngineer={selectedEngineer}
                onEngineerChange={setSelectedEngineer}
                includeArchived={includeArchived}
                onIncludeArchivedChange={setIncludeArchived}
            />

            <div className="search-container">
                <label htmlFor="note-search">Search Notes</label>

                <input
                    id="note-search"
                    type="search"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search summary, impact, category..."
                />
            </div>

            <NotesTable
                notes={filteredNotes}
                loading={loading}
                onDelete={handleDeleteNote}
                onEdit={handleEditNote}
                resultCount={filteredNotes.length}
                totalCount={notes.length}
            />
        </div>
    );
}

export default Dashboard;
