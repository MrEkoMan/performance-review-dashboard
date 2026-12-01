import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { Drawer, Tab, Tabs } from "@mui/material";
import { X } from "lucide-react";

import AddNoteForm from "./AddNoteForm.jsx";
import AddEngineerForm from "./AddEngineerForm.jsx";
import { useAuth } from "../context/useAuth.js";
import { getEngineers, updateNote } from "../api/performanceApi.js";

const CaptureContext = createContext(null);

// Default no-op implementation so components rendered outside the provider
// (unit tests) never crash on openCapture.
// eslint-disable-next-line react-refresh/only-export-components
export function useCapture() {
    return useContext(CaptureContext) ?? {
        openCapture: () => {},
        closeCapture: () => {},
        subscribeToSaves: () => () => {},
    };
}

// Pages register a handler with useCaptureSaved to refresh their data after
// a capture completes anywhere in the app (the drawer outlives any page).
// eslint-disable-next-line react-refresh/only-export-components
export function useCaptureSaved(handler) {
    const { subscribeToSaves } = useCapture();
    const handlerRef = useRef(handler);

    useEffect(() => {
        // Keep the ref current in an effect so the subscription always calls
        // the latest handler without re-subscribing on every render.
        handlerRef.current = handler;
    }, [handler]);

    useEffect(
        () =>
            subscribeToSaves((payload) => handlerRef.current(payload)),
        [subscribeToSaves],
    );
}

// Shared capture drawer (Phase 1 UX roadmap): the note and engineer capture
// forms open in a right-side slide-over instead of living at the bottom of
// the dashboard. The provider is mounted once at the app shell level so the
// app-bar button, page CTAs, and notes-table edit actions all open the same
// drawer, and pages can subscribe to successful saves to reload their data.
export function CaptureDrawerProvider({ children }) {
    const { user } = useAuth();
    const isManager = user?.role === "manager";

    const [open, setOpen] = useState(false);
    const [captureTab, setCaptureTab] = useState("note");
    const [noteToEdit, setNoteToEdit] = useState(null);
    const [defaultEngineerId, setDefaultEngineerId] = useState("");
    const [engineers, setEngineers] = useState([]);

    const saveHandlersRef = useRef(new Set());

    const openCapture = useCallback((options = {}) => {
        setCaptureTab(options.mode === "engineer" ? "engineer" : "note");
        setNoteToEdit(options.note ?? null);
        setDefaultEngineerId(options.engineerId ? String(options.engineerId) : "");
        setOpen(true);
    }, []);

    const closeCapture = useCallback(() => setOpen(false), []);

    const notifySaved = useCallback((payload) => {
        saveHandlersRef.current.forEach((handler) => handler(payload));
    }, []);

    const subscribeToSaves = useCallback((handler) => {
        saveHandlersRef.current.add(handler);
        return () => saveHandlersRef.current.delete(handler);
    }, []);

    // The engineer list is only needed when the drawer is open; fetch it
    // lazily each time the drawer opens so newly added engineers appear.
    useEffect(() => {
        if (!open) {
            return;
        }

        let cancelled = false;

        getEngineers()
            .then((data) => {
                if (!cancelled) {
                    setEngineers(Array.isArray(data) ? data : []);
                }
            })
            .catch((err) => {
                console.error("capture drawer loadEngineers failed:", err);
            });

        return () => {
            cancelled = true;
        };
    }, [open]);

    // The note form delegates editing persistence to the drawer (it has no
    // page-level owner anymore), then the drawer notifies subscribers and
    // closes itself.
    async function handleNoteUpdated(note) {
        await updateNote(note.id, {
            engineerId: Number(note.engineerId),
            noteDate: note.noteDate,
            category: note.category,
            summary: note.summary,
            details: note.details,
            impact: note.impact,
            followUpNeeded: note.followUpNeeded,
            reviewCycle: note.reviewCycle,
        });

        notifySaved({ type: "note-updated", note });
        closeCapture();
    }

    function handleNoteCreated(createdNote) {
        notifySaved({ type: "note-created", note: createdNote });
        closeCapture();
    }

    function handleEngineerCreated() {
        notifySaved({ type: "engineer-created" });
        closeCapture();
    }

    const value = useMemo(
        () => ({ openCapture, closeCapture, subscribeToSaves }),
        [openCapture, closeCapture, subscribeToSaves],
    );

    const drawerTitle = noteToEdit
        ? isManager
            ? "Edit note"
            : "Edit my context"
        : isManager
            ? "Capture"
            : "Add my context";

    return (
        <CaptureContext.Provider value={value}>
            {children}

            <Drawer
                anchor="right"
                open={open}
                onClose={closeCapture}
                sx={{ "& .MuiDrawer-paper": { width: { xs: "100%", sm: 460 } } }}
            >
                <div className="capture-drawer" aria-label="Capture panel">
                    <header className="capture-drawer-header">
                        <h2>{drawerTitle}</h2>
                        <button
                            type="button"
                            className="icon-button"
                            onClick={closeCapture}
                            aria-label="Close capture panel"
                        >
                            <X size={17} />
                        </button>
                    </header>

                    {isManager && !noteToEdit && (
                        <Tabs
                            value={captureTab}
                            onChange={(_, nextTab) => setCaptureTab(nextTab)}
                            aria-label="Capture sections"
                        >
                            <Tab value="note" label="Note" />
                            <Tab value="engineer" label="New engineer" />
                        </Tabs>
                    )}

                    {captureTab === "engineer" && isManager && !noteToEdit ? (
                        <AddEngineerForm onEngineerCreated={handleEngineerCreated} />
                    ) : (
                        <AddNoteForm
                            engineers={engineers}
                            noteToEdit={noteToEdit}
                            alwaysExpanded
                            defaultEngineerId={defaultEngineerId}
                            engineerMode={!isManager}
                            fixedEngineerId={String(user?.engineerId ?? "")}
                            onNoteCreated={handleNoteCreated}
                            onNoteUpdated={handleNoteUpdated}
                            onCancelEdit={closeCapture}
                        />
                    )}
                </div>
            </Drawer>
        </CaptureContext.Provider>
    );
}
