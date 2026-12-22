import { Link } from "react-router-dom";
import { Pencil, Trash, Trash2 } from "lucide-react";
import { formatDate } from "../utils/dates.js";

function NotesTable({
    notes = [],
    loading,
    onEdit,
    onDelete,
    canEditNote = () => true,
    resultCount,
    totalCount,
}) {
    const safeNotes = Array.isArray(notes) ? notes : [];
    const showCounts = Number.isInteger(resultCount) && Number.isInteger(totalCount);

    if (loading) {
        return <p>Loading notes...</p>
    }

    return (
        <section>
            <div className="notes-table-heading">
                <h2>Performance Evidence</h2>
                {showCounts && (
                    <p className="results-count">
                        Showing {resultCount} of {totalCount} notes
                    </p>
                )}
            </div>

            <table className="notes-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Engineer</th>
                        <th>Category</th>
                        <th>Summary</th>
                        <th>Impact</th>
                        <th>Follow-Up</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {safeNotes.length === 0 ? (
                        <tr>
                            <td colSpan="7">No notes found.</td>
                        </tr>
                    ) : (
                        safeNotes.map((note) => (
                            <tr key={note.id}>
                                <td>{formatDate(note.noteDate)}</td>
                                <td>
                                    <Link
                                        className="note-engineer-link"
                                        to={`/engineers/${note.engineerId}`}
                                    >
                                        {note.engineerName}
                                    </Link>
                                    {note.authorRole === "engineer" && (
                                        <span className="engineer-note-badge">
                                            Engineer-provided
                                        </span>
                                    )}
                                </td>
                                <td>{note.category}</td>
                                <td>{note.summary}</td>
                                <td>{note.impact || "-"}</td>
                                <td>{note.followUpNeeded ? "Yes" : "No"}</td>

                                <td className="actions-cell">
                                    {canEditNote(note) ? (
                                        <div className="table-actions">
                                            <button
                                                type="button"
                                                className="icon-button"
                                                onClick={() => onEdit?.(note)}
                                                title="Edit Note"
                                                aria-label="Edit note">
                                                <Pencil size={12} />
                                            </button>
                                            <button
                                                type="button"
                                                className="icon-button danger"
                                                onClick={() => onDelete?.(note.id)}
                                                title="Delete note"
                                                aria-label="Delete note">
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    ) : (
                                        <span className="muted-cell">Read-only</span>
                                    )}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </section>
    );
}

export default NotesTable;