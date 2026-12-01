function MetricCard({ title, value }) {
    return (
        <div className="metric-card">
            <div className="metric-title">{title}</div>
            <div className="metric-value">{value}</div>
        </div>
    );
}

function Metrics({ notes = [] }) {
    const safeNotes = Array.isArray(notes) ? notes : [];

    // Actionable metrics only (Phase 3.2): all derived client-side from the
    // notes already loaded, so there are no extra API calls.

    // Notes in the cycle that appears most often in the current list; falls
    // back to the empty string (uncycled notes) when no note has a cycle.
    const cycleCounts = safeNotes.reduce((counts, note) => {
        const cycle = note.reviewCycle || "(no cycle)";
        counts.set(cycle, (counts.get(cycle) || 0) + 1);
        return counts;
    }, new Map());

    const [mostCommonCycle, cycleCount] = [...cycleCounts.entries()].reduce(
        (best, entry) => (entry[1] > best[1] ? entry : best),
        ["", 0]
    );

    // Distinct engineers with at least one note in the filtered set.
    const engineersCovered = new Set(
        safeNotes.map((note) => String(note.engineerId))
    ).size;

    const openFollowUps = safeNotes.filter(
        (note) => note.followUpNeeded
    ).length;

    const growthAreas = safeNotes.filter(
        (note) => note.category === "Growth Area"
    ).length;

    return (
        <div className="metrics">
            <MetricCard
                title={`Notes this cycle${cycleCount ? ` (${mostCommonCycle === "(no cycle)" ? "uncycled" : mostCommonCycle})` : ""}`}
                value={cycleCount}
            />
            <MetricCard title="Engineers covered" value={engineersCovered} />
            <MetricCard title="Open follow-ups" value={openFollowUps} />
            <MetricCard title="Growth areas" value={growthAreas} />
        </div>
    );
}

export default Metrics;
