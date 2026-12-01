import "@testing-library/jest-dom/vitest";

import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// Unmount React trees between tests so DOM state never leaks across cases.
afterEach(() => {
  cleanup();
});

// jsdom lacks window.confirm; panels use it for destructive actions.
window.confirm = vi.fn(() => true);
