import { Link, useParams, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Archive, ArrowLeft, NotepadText, Undo2, X } from "lucide-react";
import { Box, Dialog, Slide, Tab, Tabs } from "@mui/material";
import { formatDate } from "../utils/dates.js";

import {
    deleteNote,
    createGoal,
    createOneOnOne,
    deleteGoal,
    deleteOneOnOne,
    createFollowUp,
    createDevelopmentPlan,
    createRecognition,
    deleteDevelopmentPlan,
    deleteFollowUp,
    deleteRecognition,
    getDevelopmentPlans,
    getEngineers,
    getGoals,
    getNotes,
    getOneOnOnes,
    getFollowUps,
    getOnboardingProfile,
    getRecognitions,
    getTimeline,
    updateGoal,
    updateDevelopmentPlan,
    updateOneOnOne,
    upsertOnboardingProfile,
    updateFollowUp,
    updateRecognition,
    updateEngineer,
    archiveEngineer,
    restoreEngineer,
} from "../api/performanceApi.js";

import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useToast } from "../components/Toast.jsx";
import { useCapture, useCaptureSaved } from "../components/CaptureDrawer.jsx";
import JiraEvidencePanel from "../components/JiraEvidencePanel.jsx";
import GitEvidencePanel from "../components/GitEvidencePanel.jsx";
import EvidenceHarvestStepper from "../components/EvidenceHarvestStepper.jsx";
import NotesTable from "../components/NotesTables.jsx";
import GoalsPanel from "../components/GoalsPanel.jsx";
import DevelopmentPlanPanel from "../components/DevelopmentPlanPanel.jsx";
import OneOnOnesPanel from "../components/OneOnOnesPanel.jsx";
import OneOnOnePrepPanel from "../components/OneOnOnePrepPanel.jsx";
import OnboardingProfilePanel from "../components/OnboardingProfilePanel.jsx";
import AIInsightsPanel from "../components/AIInsightsPanel.jsx";
import FollowUpsPanel from "../components/FollowUpsPanel.jsx";
import RecognitionPanel from "../components/RecognitionPanel.jsx";
import TimelinePanel from "../components/TimelinePanel.jsx";
import PortalAccessCard from "../components/PortalAccessCard.jsx";
import { useAuth } from "../context/useAuth.js";
import { notifyOneOnOnesChanged } from "../utils/oneOnOneEvents.js";
import {
    MOTION_STANDARD,
    MOTION_EASE,
    usePrefersReducedMotion,
} from "../components/motion.jsx";

// Tab order drives the slide direction: content enters from the left when
// moving to a later tab and from the right when moving back.
const TAB_ORDER = [
    "overview",
    "evidence",
    "goals",
    "development-plan",
    "onboarding",
    "one-on-ones",
    "follow-ups",
    "recognition",
    "timeline",
    "ai-insights",
];

// Wraps profile tab content in a short directional slide keyed on the active
// tab. The previous content unmounts immediately (no cross-fade stack), the
// new content slides in from the direction of travel — enough motion to read
// as "flow" without delaying interaction. The direction is computed by the
// tab change handler, so no render-phase or effect-phase state juggling.
function TabContentSlide({ activeKey, direction, children }) {
    const reducedMotion = usePrefersReducedMotion();

    return (
        <Slide
            direction={direction}
            in
            key={activeKey}
            timeout={reducedMotion ? 0 : MOTION_STANDARD}
            easing={MOTION_EASE}
            appear={!reducedMotion}
        >
            <div>{children}</div>
        </Slide>
    );
}

function EngineerProfilePage() {
    const { engineerId } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const { user } = useAuth();
    const { showToast } = useToast();
    const { openCapture } = useCapture();
    const [confirmState, setConfirmState] = useState(null);
    // Managers see the full management surface; engineers get a read-only
    // profile with a self-context composer on the evidence tab.
    const isManager = user?.role === "manager";
    const isSelfProfile = Boolean(
        user?.role === "engineer" &&
        String(user.engineerId) === String(engineerId)
    );

    const [engineers, setEngineers] = useState([]);
    const [engineer, setEngineer] = useState(null);
    const [notes, setNotes] = useState([]);
    const [goals, setGoals] = useState([]);
    const [oneOnOnes, setOneOnOnes] = useState([]);
    const [followUps, setFollowUps] = useState([]);
    const [recognitions, setRecognitions] = useState([]);
    const [timeline, setTimeline] = useState([]);
    const [developmentPlans, setDevelopmentPlans] = useState([]);
    const [onboardingProfile, setOnboardingProfile] = useState(null);
    // The active tab lives in the URL (?tab=...), so a reload, shared link,
    // or browser back button returns to the section the user was on.
    const activeTab = searchParams.get("tab") || "overview";
    const highlightMeetingId = searchParams.get("meeting") || "";
    const autoEditMeeting = searchParams.get("edit") === "1" ? highlightMeetingId : "";

    // Slide direction for the tab transition: rightward travel (to a later
    // tab) enters from the left, like flipping pages forward. Reset to "left"
    // when landing on the page directly so the initial mount animates
    // consistently.
    const [tabDirection, setTabDirection] = useState("left");

    function setActiveTab(nextTab) {
        const nextIndex = TAB_ORDER.indexOf(nextTab);
        const currentIndex = TAB_ORDER.indexOf(activeTab);

        if (nextIndex !== -1 && currentIndex !== -1) {
            setTabDirection(nextIndex >= currentIndex ? "left" : "right");
        }

        setSearchParams(
            (current) => {
                const params = new URLSearchParams(current);
                params.set("tab", nextTab);
                // The ?meeting= deep link only applies to the 1:1s tab.
                if (nextTab !== "one-on-ones") {
                    params.delete("meeting");
                    params.delete("edit");
                }
                return params;
            },
            { replace: true },
        );
    }
    const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
    const [departureReason, setDepartureReason] = useState("resigned");
    const [departureDate, setDepartureDate] = useState("");
    const [departureNotes, setDepartureNotes] = useState("");
    const [archiving, setArchiving] = useState(false);
    const [jiraUsernameDraft, setJiraUsernameDraft] = useState("");
    const [gitHubUsernameDraft, setGitHubUsernameDraft] = useState("");
    const [gitlabUsernameDraft, setGitlabUsernameDraft] = useState("");
    const [savingIntegrationUsernames, setSavingIntegrationUsernames] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadProfile() {
        try {
            setLoading(true);
            setError("");

            // archived=all so a departed engineer's profile still loads; the
            // dashboard filter dropdown keeps its default active-only list.
            const [engineerData, noteData, goalData, oneOnOneData, followUpData, recognitionData, timelineData, developmentPlanData] = await Promise.all([
                getEngineers({ archived: "all" }),
                getNotes(engineerId),
                getGoals(engineerId),
                getOneOnOnes(engineerId),
                getFollowUps(engineerId),
                getRecognitions(engineerId),
                getTimeline(engineerId),
                getDevelopmentPlans(engineerId),
            ]);

            // The onboarding profile is optional (one per engineer); a 404 means
            // none exists yet, which is a normal state rather than a load failure.
            let profileData = null;
            try {
                profileData = await getOnboardingProfile(engineerId);
            } catch (profileErr) {
                if (profileErr?.status !== 404 && !/not found/i.test(profileErr.message)) {
                    throw profileErr;
                }
            }

            const safeEngineers = Array.isArray(engineerData) ? engineerData : [];
            const safeNotes = Array.isArray(noteData) ? noteData : [];
            const matchingEngineer = safeEngineers.find((item) => String(item.id) === String(engineerId));

            setEngineers(safeEngineers);
            setEngineer(matchingEngineer ?? null);
            setJiraUsernameDraft(matchingEngineer?.jiraUsername || "");
            setGitHubUsernameDraft(matchingEngineer?.githubUsername || "");
            setGitlabUsernameDraft(matchingEngineer?.gitlabUsername || "");
            setNotes(safeNotes);
            setGoals(Array.isArray(goalData) ? goalData : []);
            setOneOnOnes(Array.isArray(oneOnOneData) ? oneOnOneData : []);
            setFollowUps(Array.isArray(followUpData) ? followUpData : []);
            setRecognitions(Array.isArray(recognitionData) ? recognitionData : []);
            setTimeline(Array.isArray(timelineData) ? timelineData : []);
            setDevelopmentPlans(Array.isArray(developmentPlanData) ? developmentPlanData : []);
            setOnboardingProfile(profileData);
        } catch (err) {
            console.error("Failed to load engineer profile:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        // Synchronize the route parameter with its API-backed profile.
        loadProfile();
        // loadProfile intentionally closes over engineerId.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [engineerId]);

    function handleEditNote(note) {
        // Editing opens the shared capture drawer pre-filled; the triggering
        // table row stays in place (no scroll-to-top teleport).
        openCapture({ note });
    }

    // The capture drawer is app-level; when a note is created/updated from it
    // (including the engineer's own "Add my context" flow), refresh the
    // profile data so the evidence tab reflects it immediately.
    useCaptureSaved(() => {
        loadProfile();
    });

    // Engineers may only edit their own self-context entries; manager-recorded
    // evidence is read-only for them. Managers can edit everything.
    function canEditNote(note) {
        if (isManager) {
            return true;
        }
        return isSelfProfile && note.authorRole === "engineer";
    }

    async function handleDeleteNote(noteId) {
        setConfirmState({
            title: "Delete note",
            message: "Are you sure you want to delete this note?",
            destructive: true,
            onConfirm: async () => {
                try {
                    setError("");

                    await deleteNote(noteId);
                    showToast("Note deleted");

                    await loadProfile();
                } catch (err) {
                    console.error("Failed to delete note:", err);
                    setError(err.message);
                }
            },
        });
    }

    async function handleCreateGoal(goal) {
        await createGoal(engineerId, goal);
        await loadProfile();
    }

    async function handleUpdateGoal(goalId, goal) {
        await updateGoal(goalId, goal);
        await loadProfile();
    }

    async function handleDeleteGoal(goalId) {
        await deleteGoal(goalId);
        await loadProfile();
    }

    async function handleCreateDevelopmentPlan(targetEngineerId, plan) {
        await createDevelopmentPlan(targetEngineerId, plan);
        await loadProfile();
    }

    async function handleUpdateDevelopmentPlan(planId, plan) {
        await updateDevelopmentPlan(planId, plan);
        await loadProfile();
    }

    async function handleDeleteDevelopmentPlan(planId) {
        await deleteDevelopmentPlan(planId);
        await loadProfile();
    }

    async function handleCreateGoalFromPlan(targetEngineerId, goal) {
        const created = await createGoal(targetEngineerId, goal);
        await loadProfile();
        return created;
    }

    async function saveIntegrationUsernames() {
        try {
            setSavingIntegrationUsernames(true);
            setError("");
            await updateEngineer(engineerId, {
                name: engineer.name,
                role: engineer.role,
                level: engineer.level,
                team: engineer.team,
                careerGoal: engineer.careerGoal,
                reviewCycle: engineer.reviewCycle,
                jiraUsername: jiraUsernameDraft.trim(),
                githubUsername: gitHubUsernameDraft.trim(),
                gitlabUsername: gitlabUsernameDraft.trim(),
            });
            await loadProfile();
        } catch (err) {
            setError(err.message);
        } finally {
            setSavingIntegrationUsernames(false);
        }
    }

    async function handleArchive(event) {
        event.preventDefault();
        try {
            setArchiving(true);
            setError("");
            await archiveEngineer(engineerId, {
                departureDate,
                departureReason,
                departureNotes,
            });
            setArchiveDialogOpen(false);
            await loadProfile();
        } catch (err) {
            setError(err.message);
        } finally {
            setArchiving(false);
        }
    }

    async function handleRestore() {
        setConfirmState({
            title: "Restore engineer",
            message: `Restore ${engineer?.name} to the active roster? Their history stays intact and they reappear on the dashboard.`,
            confirmLabel: "Restore",
            onConfirm: async () => {
                try {
                    setError("");
                    await restoreEngineer(engineerId);
                    showToast(`${engineer?.name} restored to active`);
                    await loadProfile();
                } catch (err) {
                    setError(err.message);
                }
            },
        });
    }

    async function handleCreateOneOnOne(meeting) {
        await createOneOnOne(engineerId, meeting);
        await loadProfile();
        notifyOneOnOnesChanged();
    }

    async function handleUpdateOneOnOne(meetingId, meeting) {
        await updateOneOnOne(meetingId, meeting);
        await loadProfile();
        notifyOneOnOnesChanged();
    }

    async function handleDeleteOneOnOne(meetingId) {
        await deleteOneOnOne(meetingId);
        await loadProfile();
        notifyOneOnOnesChanged();
    }

    // The 1:1 prep drawer mutates meetings (create or append topics) and
    // reports back through onPrepMeetingChanged (loadProfile), keeping the
    // page's meeting list in sync without a manual refresh.

    async function handleUpsertOnboardingProfile(profile) {
        await upsertOnboardingProfile(engineerId, profile);
        await loadProfile();
    }

    async function handleCreateFollowUp(followUp) {
        await createFollowUp(engineerId, followUp);
        await loadProfile();
    }

    async function handleUpdateFollowUp(followUpId, followUp) {
        await updateFollowUp(followUpId, followUp);
        await loadProfile();
    }

    async function handleDeleteFollowUp(followUpId) {
        await deleteFollowUp(followUpId);
        await loadProfile();
    }

    async function handleCreateRecognition(recognition) {
        await createRecognition(engineerId, recognition);
        await loadProfile();
    }

    async function handleUpdateRecognition(recognitionId, recognition) {
        await updateRecognition(recognitionId, recognition);
        await loadProfile();
    }

    async function handleDeleteRecognition(recognitionId) {
        await deleteRecognition(recognitionId);
        await loadProfile();
    }

    if (loading) {
        return (
            <main>
                <p>Loading engineer profiles...</p>
            </main>
        );
    }

    if (!engineer) {
        return (
            <main>
                <Link to="/" className="back-link">
                    <ArrowLeft size={18} />
                    Back to Dashboard
                </Link>

                <div className="error">
                    Engineer with ID {engineerId} was not found.
                </div>
            </main>
        );
    }

    const safeNotes = Array.isArray(notes) ? notes : [];
    const followUpCount = safeNotes.filter((note) => note.followUpNeeded).length;
    const openStructuredFollowUps = followUps.filter((item) =>
        ["open", "in_progress"].includes(item.status)
    );
    const overdueStructuredFollowUps = openStructuredFollowUps.filter(
        (item) => item.dueDate && item.dueDate < new Date().toISOString().slice(0, 10)
    );

    const latestNote = [...safeNotes]
        .filter((note) => note.noteDate)
        .sort(
            (first, second) =>
                new Date(second.noteDate) - new Date(first.noteDate)
        )[0];
    const latestRecognition = recognitions[0];

    return (
        <main>
            <ConfirmDialog
                open={Boolean(confirmState)}
                title={confirmState?.title}
                message={confirmState?.message}
                confirmLabel={confirmState?.confirmLabel}
                destructive={confirmState?.destructive}
                onCancel={() => setConfirmState(null)}
                onConfirm={() => {
                    confirmState?.onConfirm?.();
                    setConfirmState(null);
                }}
            />
            <section className="engineer-profile">
                <Link to="/" className="back-link">
                    <ArrowLeft size={18} />
                    Back to Dashboard
                </Link>

                {error && (
                    <div className="error">
                        Error: {error}
                    </div>
                )}

                {isManager && engineer?.archived && (
                    <div className="archived-banner">
                        <div>
                            <p className="archived-banner-title">
                                <Archive size={16} /> Archived — {engineer.departureReason === "resigned" ? "resigned" : engineer.departureReason === "terminated" ? "terminated" : "departed"}
                                {engineer.departureDate ? ` on ${formatDate(engineer.departureDate)}` : ""}
                            </p>
                            <p className="archived-banner-body">
                                This engineer is archived. History is preserved and
                                read-only dashboards exclude them. Their profile,
                                notes, goals, and records remain fully accessible here.
                            </p>
                            {engineer.departureNotes && (
                                <p className="archived-banner-body">{engineer.departureNotes}</p>
                            )}
                        </div>
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={handleRestore}
                            disabled={archiving}
                        >
                            <Undo2 size={15} /> Restore to active
                        </button>
                    </div>
                )}

                <header className="profile-header">
                    <div>
                        <p className="profile-eyebrow">
                            Engineer Profile
                        </p>

                        <h1>{engineer.name}</h1>

                        <p className="profile-subtitle">
                            {[
                                engineer.role,
                                engineer.level,
                                engineer.team,
                            ]
                                .filter(Boolean)
                                .join(" . ") || "Engineer details not recorded"}
                        </p>
                    </div>

                    <div className="profile-header-actions">
                        <div className="profile-review-cycle">
                            <span>Review Cycle</span>
                            <strong>
                                {engineer.reviewCycle || "Not assigned"}
                            </strong>
                        </div>
                        {isManager && (
                            <button
                                type="button"
                                className="secondary-button archive-button"
                                onClick={() => {
                                    setDepartureReason("resigned");
                                    setDepartureDate(new Date().toISOString().slice(0, 10));
                                    setDepartureNotes("");
                                    setArchiveDialogOpen(true);
                                }}
                                disabled={engineer.archived}
                                title={engineer.archived ? "Already archived" : "Archive this engineer (resignation or termination)"}
                            >
                                <Archive size={15} /> Archive
                            </button>
                        )}
                    </div>
                </header>

                {isManager && (
                    <div className="jira-username-row">
                        <label htmlFor="jira-username-input">
                            Jira Username
                        </label>
                        <input
                            id="jira-username-input"
                            value={jiraUsernameDraft}
                            onChange={(event) => setJiraUsernameDraft(event.target.value)}
                            placeholder="e.g. brody.clark"
                            disabled={savingIntegrationUsernames}
                        />
                        <label htmlFor="github-username-input">
                            GitHub Username
                        </label>
                        <input
                            id="github-username-input"
                            value={gitHubUsernameDraft}
                            onChange={(event) => setGitHubUsernameDraft(event.target.value)}
                            placeholder="e.g. brody-dev"
                            disabled={savingIntegrationUsernames}
                        />
                        <label htmlFor="gitlab-username-input">
                            GitLab Username
                        </label>
                        <input
                            id="gitlab-username-input"
                            value={gitlabUsernameDraft}
                            onChange={(event) => setGitlabUsernameDraft(event.target.value)}
                            placeholder="e.g. brody.dev"
                            disabled={savingIntegrationUsernames}
                        />
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={saveIntegrationUsernames}
                            disabled={savingIntegrationUsernames}
                        >
                            {savingIntegrationUsernames ? "Saving..." : "Save"}
                        </button>
                    </div>
                )}

                <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
                    <Tabs
                        value={activeTab}
                        onChange={(_, value) => setActiveTab(value)}
                        variant="scrollable"
                        scrollButtons="auto"
                        aria-label="Engineer profile sections"
                    >
                        <Tab value="overview" label="Overview" />
                        <Tab value="evidence" label={isSelfProfile ? `My Context (${safeNotes.length})` : `Evidence (${safeNotes.length})`} />
                        <Tab value="goals" label={`Goals (${goals.length})`} />
                        <Tab value="development-plan" label={`Development Plan (${developmentPlans.length})`} />
                        <Tab value="onboarding" label="Onboarding" />
                        <Tab value="one-on-ones" label={`1:1s (${oneOnOnes.length})`} />
                        <Tab value="follow-ups" label={`Follow-ups (${followUps.length})`} />
                        <Tab value="recognition" label={`Recognition (${recognitions.length})`} />
                        <Tab value="timeline" label="Timeline" />
                        {isManager && <Tab value="ai-insights" label="AI Insights" />}
                    </Tabs>
                </Box>

                {/* Phase 2 motion: tab content slides horizontally in the
                    direction of travel instead of blinking between renders.
                    Keyed on the active tab so each switch remounts with a
                    short slide; reduced-motion users get an instant swap. */}
                <TabContentSlide activeKey={activeTab} direction={tabDirection}>

                {isSelfProfile && (
                    <div className="engineer-portal-banner">
                        <p>
                            You are viewing your own profile. Manager-recorded
                            evidence is read-only; use <strong>My Context</strong> to
                            share what you have been working on with your manager.
                        </p>
                    </div>
                )}

                {activeTab === "overview" && (
                    <>
                        {isManager && <PortalAccessCard engineerId={engineerId} />}

                        {/* Phase 4 density: a compact 4-stat row replaces the
                            full Metrics component here; the dashboard keeps
                            the complete metrics. */}
                        <div className="overview-stat-row">
                            <div className="overview-stat">
                                <span className="overview-stat-value">{safeNotes.length}</span>
                                <span className="overview-stat-label">evidence notes</span>
                            </div>
                            <div className="overview-stat">
                                <span className="overview-stat-value">{followUpCount}</span>
                                <span className="overview-stat-label">open follow-ups</span>
                            </div>
                            <div className="overview-stat">
                                <span className="overview-stat-value">{overdueStructuredFollowUps.length}</span>
                                <span className="overview-stat-label">overdue actions</span>
                            </div>
                            <div className="overview-stat">
                                <span className="overview-stat-value">{recognitions.length}</span>
                                <span className="overview-stat-label">recognition</span>
                            </div>
                        </div>

                        <div className="profile-details-grid">
                            <article className="profile-card">
                                <h2>Career Goal</h2>
                                <p>{engineer.careerGoal || "No career goal has been recorded."}</p>
                                <p className="profile-card-meta">
                                    Most recent note {formatDate(latestNote?.noteDate) || "none"}
                                    {" · "}Most recent recognition {formatDate(latestRecognition?.recognitionDate) || "none"}
                                    {" · "}{openStructuredFollowUps.length} open action item
                                    {openStructuredFollowUps.length === 1 ? "" : "s"}
                                </p>
                            </article>
                            <article className="profile-card">
                                <h2>Manager Focus</h2>
                                <p>Capture accomplishments, coaching themes, operational contributions, recognition, and career-development evidence throughout the review cycle.</p>
                                {overdueStructuredFollowUps.length > 0 ? (
                                    <p className="profile-attention">
                                        {overdueStructuredFollowUps.length} structured action
                                        {overdueStructuredFollowUps.length === 1 ? "" : "s"} overdue.
                                    </p>
                                ) : followUpCount > 0 ? (
                                    <p className="profile-attention">
                                        {followUpCount} open follow-up{followUpCount === 1 ? "" : "s"} require attention.
                                    </p>
                                ) : <p>No open follow-ups.</p>}
                            </article>
                        </div>
                    </>
                )}

                {activeTab === "evidence" && (
                    <>
                        {isManager && (
                            <EvidenceHarvestStepper>
                                <JiraEvidencePanel
                                    provider="jira"
                                    engineerId={engineerId}
                                    engineer={engineer}
                                    onNotesChanged={loadProfile}
                                />
                                <GitEvidencePanel
                                    provider="github"
                                    engineerId={engineerId}
                                    engineer={engineer}
                                    onNotesChanged={loadProfile}
                                />
                                <GitEvidencePanel
                                    provider="gitlab"
                                    engineerId={engineerId}
                                    engineer={engineer}
                                    onNotesChanged={loadProfile}
                                />
                            </EvidenceHarvestStepper>
                        )}
                        <button
                            type="button"
                            className="secondary-button evidence-capture-cta"
                            onClick={() =>
                                openCapture({
                                    engineerId: engineerId,
                                })
                            }
                        >
                            <NotepadText size={15} />
                            {isManager
                                ? "Log evidence for this engineer"
                                : "Add my context"}
                        </button>
                        <NotesTable
                            notes={safeNotes}
                            loading={loading}
                            onEdit={handleEditNote}
                            onDelete={handleDeleteNote}
                            canEditNote={canEditNote}
                        />
                    </>
                )}

                {activeTab === "goals" && (
                    <GoalsPanel
                        goals={goals}
                        reviewCycle={engineer.reviewCycle}
                        onCreate={handleCreateGoal}
                        onUpdate={handleUpdateGoal}
                        onDelete={handleDeleteGoal}
                        readOnly={!isManager}
                    />
                )}

                {activeTab === "development-plan" && (
                    <DevelopmentPlanPanel
                        engineerId={engineerId}
                        plans={developmentPlans}
                        goals={goals}
                        reviewCycle={engineer.reviewCycle}
                        engineers={engineers}
                        onCreate={handleCreateDevelopmentPlan}
                        onUpdate={handleUpdateDevelopmentPlan}
                        onDelete={handleDeleteDevelopmentPlan}
                        onCreateGoal={handleCreateGoalFromPlan}
                        readOnly={!isManager}
                    />
                )}

                {activeTab === "onboarding" && (
                    <OnboardingProfilePanel
                        profile={onboardingProfile}
                        onSave={handleUpsertOnboardingProfile}
                        readOnly={!isManager}
                    />
                )}

                {activeTab === "one-on-ones" && (
                    <>
                        {/* The onboarding summary card moved into the 1:1
                            prep slide-over (Phase 4), where it is actually
                            useful mid-conversation-prep. */}
                        <OneOnOnesPanel
                            meetings={oneOnOnes}
                            onCreate={handleCreateOneOnOne}
                            onUpdate={handleUpdateOneOnOne}
                            onDelete={handleDeleteOneOnOne}
                            onFollowUp={isManager ? handleCreateFollowUp : null}
                            readOnly={!isManager}
                            engineerId={isManager ? engineerId : ""}
                            onPrepMeetingChanged={loadProfile}
                            onboardingProfile={isManager ? onboardingProfile : null}
                            highlightMeetingId={highlightMeetingId}
                            autoEditMeetingId={isManager ? autoEditMeeting : ""}
                        />
                        {/* The prep brief moved into the app-level slide-over
                            (Phase 4): each scheduled meeting card has a prep
                            button, so the panel no longer renders inline. */}
                    </>
                )}

                {activeTab === "follow-ups" && (
                    <FollowUpsPanel
                        followUps={followUps}
                        notes={safeNotes}
                        goals={goals}
                        meetings={oneOnOnes}
                        onCreate={handleCreateFollowUp}
                        onUpdate={handleUpdateFollowUp}
                        onDelete={handleDeleteFollowUp}
                        readOnly={!isManager}
                    />
                )}

                {activeTab === "recognition" && (
                    <RecognitionPanel
                        engineerId={engineerId}
                        recognitions={recognitions}
                        reviewCycle={engineer.reviewCycle}
                        onCreate={handleCreateRecognition}
                        onUpdate={handleUpdateRecognition}
                        onDelete={handleDeleteRecognition}
                        onAttachmentChange={loadProfile}
                        readOnly={!isManager}
                    />
                )}

                {activeTab === "timeline" && (
                    <TimelinePanel
                        events={timeline}
                        reviewCycle={engineer.reviewCycle}
                        onNavigate={setActiveTab}
                    />
                )}

                {activeTab === "ai-insights" && isManager && (
                    <AIInsightsPanel
                        engineerId={engineerId}
                        engineer={engineer}
                    />
                )}
                </TabContentSlide>
            </section>

            {isManager && (
            <Dialog
                open={archiveDialogOpen}
                onClose={archiving ? undefined : () => setArchiveDialogOpen(false)}
                fullWidth
                maxWidth="sm"
                aria-label="Archive engineer"
            >
                <form className="archive-form" onSubmit={handleArchive}>
                    <div className="archive-form-heading">
                        <h3>Archive {engineer?.name}</h3>
                        <button
                            type="button"
                            className="icon-button"
                            onClick={() => setArchiveDialogOpen(false)}
                            aria-label="Close archive dialog"
                        >
                            <X size={17} />
                        </button>
                    </div>
                    <p className="archive-form-note">
                        Archiving marks {engineer?.name} as departed. Nothing is
                        deleted — notes, goals, 1:1s, recognition, and history are
                        preserved. They are removed from dashboard aggregates and
                        the active engineer filter, and can be restored at any time.
                    </p>
                    <label>
                        Departure reason
                        <select
                            name="departureReason"
                            value={departureReason}
                            onChange={(event) => setDepartureReason(event.target.value)}
                            required
                        >
                            <option value="resigned">Resigned</option>
                            <option value="terminated">Terminated</option>
                            <option value="other">Other</option>
                        </select>
                    </label>
                    <label>
                        Departure date
                        <input
                            type="date"
                            name="departureDate"
                            value={departureDate}
                            onChange={(event) => setDepartureDate(event.target.value)}
                        />
                    </label>
                    <label>
                        Notes (optional)
                        <textarea
                            name="departureNotes"
                            rows="3"
                            placeholder="e.g. Left for a role at another company; eligible for rehire."
                            value={departureNotes}
                            onChange={(event) => setDepartureNotes(event.target.value)}
                        />
                    </label>
                    {error && <div className="error">Error: {error}</div>}
                    <div className="form-actions">
                        <button type="submit" disabled={archiving}>
                            {archiving ? "Archiving..." : "Archive engineer"}
                        </button>
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={() => setArchiveDialogOpen(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </Dialog>
            )}
        </main>
    );
}

export default EngineerProfilePage;
