import { useNavigate } from "react-router-dom";

// Phase 3.1: selecting an engineer navigates straight to their profile.
// "All Engineers" (empty value) just clears the filter without navigating.
function EngineerFilter({
    engineers,
    selectedEngineer,
    onEngineerChange,
    includeArchived,
    onIncludeArchivedChange,
}) {
    const navigate = useNavigate();

    function handleEngineerChange(value) {
        onEngineerChange(value);

        if (value) {
            navigate(`/engineers/${value}`);
        }
    }

    return (
        <div className="toolbar">
            <div className="filter-field">
                <label htmlFor="engineer-filter">Engineer</label>

                <select
                    id="engineer-filter"
                    value={selectedEngineer ?? ""}
                    onChange={(event) => handleEngineerChange(event.target.value)}
                >
                    <option value="">All Engineers</option>

                    {engineers.map((engineer) => (
                        <option key={engineer.id} value={engineer.id}>
                            {engineer.archived
                                ? `${engineer.name} (archived)`
                                : engineer.name}
                        </option>
                    ))}
                </select>
            </div>

            <div className="filter-field filter-field-checkbox">
                <input
                    id="include-archived"
                    type="checkbox"
                    checked={includeArchived}
                    onChange={(event) => onIncludeArchivedChange(event.target.checked)}
                />
                <label htmlFor="include-archived">Include archived</label>
            </div>
        </div>
    );
}

export default EngineerFilter;
