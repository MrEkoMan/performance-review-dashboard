import { useEffect, useState } from "react";
import { Collapse, Grow } from "@mui/material";
import { ChevronRight } from "lucide-react";

// Shared hook: reads the OS reduced-motion preference so JS-driven
// transitions (MUI Collapse/Slide/Grow) can switch themselves off the same
// way the global CSS media query does.
// eslint-disable-next-line react-refresh/only-export-components
export function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(() =>
        typeof window === "undefined" || !window.matchMedia
            ? false
            : window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );

    useEffect(() => {
        if (!window.matchMedia) {
            return undefined;
        }

        const query = window.matchMedia("(prefers-reduced-motion: reduce)");

        function handleChange(event) {
            setReduced(event.matches);
        }

        query.addEventListener("change", handleChange);
        return () => query.removeEventListener("change", handleChange);
    }, []);

    return reduced;
}

// Shared timing/easing values. MUI transition props accept duration and
// easing directly; the values mirror the CSS motion tokens in index.css
// (--motion-fast / --motion-standard / --motion-ease).
export const MOTION_FAST = 160;
export const MOTION_STANDARD = 240;
export const MOTION_EASE = "cubic-bezier(0.2, 0, 0, 1)";

// Height-animated collapsible panel. Drop-in replacement for the native
// <details>/<summary> panels: same collapsed-by-default count-badge header,
// but the open/close animates instead of snapping.
export function CollapsePanel({ title, count, open, onToggle, children }) {
    return (
        <section className="panel-collapsible">
            <button
                type="button"
                className="panel-collapsible-summary"
                onClick={onToggle}
                aria-expanded={open}
            >
                <span className="panel-collapsible-chevron" aria-hidden="true">
                    <ChevronRight size={18} />
                </span>
                <span className="panel-collapsible-title">{title}</span>
                {Number.isInteger(count) && (
                    <span className="panel-collapsible-count">{count}</span>
                )}
            </button>

            <Collapse in={open} timeout={MOTION_STANDARD} easing={MOTION_EASE}>
                <div className="panel-collapsible-body">{children}</div>
            </Collapse>
        </section>
    );
}

// Quick mount/unmount transition for panel content (fade + slight rise).
// Used when filtered lists swap out and when skeleton content hands over to
// real data.
export function FadeIn({ children, timeout = MOTION_STANDARD, ...rest }) {
    return (
        <Grow in timeout={timeout} easing={MOTION_EASE} {...rest}>
            <div>{children}</div>
        </Grow>
    );
}
