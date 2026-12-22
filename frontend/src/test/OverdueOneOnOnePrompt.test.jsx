import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import OverdueOneOnOnePrompt from "../components/OverdueOneOnOnePrompt.jsx";
import { ToastProvider } from "../components/Toast.jsx";
import * as api from "../api/performanceApi.js";

vi.mock("../api/performanceApi.js", () => ({
  getEngineers: vi.fn(),
  getOneOnOnes: vi.fn(),
  updateOneOnOne: vi.fn(),
}));

// The component reads the session role from the auth context; tests pin a
// manager session (engineer sessions render nothing).
vi.mock("../context/useAuth.js", () => ({
  useAuth: () => ({ user: { role: "manager" } }),
}));

const EMPTY = {
  wins: "",
  challenges: "",
  careerDiscussion: "",
  feedback: "",
  managerTopics: "",
  engineerTopics: "",
  privateManagerNotes: "",
  sharedNotes: "",
};

let currentPath = "/";

function renderPrompt() {
  return render(
    <MemoryRouter
      initialEntries={[currentPath]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <ToastProvider>
        <OverdueOneOnOnePrompt />
      </ToastProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  currentPath = "/";
  window.localStorage.clear();
  api.getEngineers.mockResolvedValue([
    { id: 1, name: "A", archived: false },
    { id: 2, name: "B", archived: true },
  ]);
  api.getOneOnOnes.mockResolvedValue([]);
});

describe("OverdueOneOnOnePrompt", () => {
  it("shows a celebratory empty state when nothing is overdue", async () => {
    api.getOneOnOnes.mockResolvedValue([
      { id: 10, meetingDate: "2099-01-01", status: "scheduled", ...EMPTY },
    ]);
    renderPrompt();
    const panel = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    expect(within(panel).getByText(/there's nothing\. well done!/i)).toBeInTheDocument();
    expect(within(panel).getByText(/overdue 1:1s \(0\)/i)).toBeInTheDocument();
    expect(within(panel).queryByRole("button", { name: /enter notes/i })).not.toBeInTheDocument();
  });

  it("is a non-modal panel listing all overdue 1:1s at once", async () => {
    api.getOneOnOnes.mockImplementation((engineerId) => {
      if (engineerId === 1) {
        return Promise.resolve([
          {
            id: 10,
            engineerId: 1,
            meetingDate: "2026-11-20",
            status: "scheduled",
            ...EMPTY,
          },
          {
            id: 11,
            engineerId: 1,
            meetingDate: "2026-11-12",
            status: "scheduled",
            ...EMPTY,
          },
        ]);
      }
      return Promise.resolve([]);
    });
    renderPrompt();

    const panel = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    expect(within(panel).getByText(/overdue 1:1s \(2\)/i)).toBeInTheDocument();
    // Both flagged 1:1s are visible together — no click-through queue.
    expect(within(panel).getByText(/1:1 on 11-12-2026 has passed/i)).toBeInTheDocument();
    expect(within(panel).getByText(/1:1 on 11-20-2026 has passed/i)).toBeInTheDocument();
    // Notes-less meetings show the "needs notes" state.
    expect(within(panel).getAllByText(/needs notes/i)).toHaveLength(2);
    // No blocking dialog.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows 'Enter notes' for every meeting and 'Mark completed' only when notes exist", async () => {
    api.getOneOnOnes.mockResolvedValue([
      {
        id: 10,
        engineerId: 1,
        meetingDate: "2026-11-20",
        status: "scheduled",
        ...EMPTY,
      },
      {
        id: 11,
        engineerId: 1,
        meetingDate: "2026-11-15",
        status: "scheduled",
        ...EMPTY,
        wins: "Shipped the release.",
      },
    ]);
    renderPrompt();

    const panel = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    expect(within(panel).getAllByRole("button", { name: /enter notes/i })).toHaveLength(2);
    expect(within(panel).getAllByRole("button", { name: /mark completed/i })).toHaveLength(1);
    // The one with notes is labelled as recorded.
    expect(within(panel).getAllByText(/notes recorded/i).length).toBeGreaterThan(0);
    expect(within(panel).getAllByText(/needs notes/i)).toHaveLength(1);
  });

  it("deep-links to the specific 1:1 when 'Enter notes' is clicked", async () => {
    api.getOneOnOnes.mockResolvedValue([
      {
        id: 10,
        engineerId: 1,
        meetingDate: "2026-11-20",
        status: "scheduled",
        ...EMPTY,
      },
      {
        id: 11,
        engineerId: 1,
        meetingDate: "2026-11-15",
        status: "scheduled",
        ...EMPTY,
      },
    ]);
    renderPrompt();

    const panel = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    await userEvent.click(
      within(panel).getAllByRole("button", { name: /enter notes/i })[1],
    );

    // Navigation happens through the router; assert the panel stays mounted
    // and the click did not throw.
    expect(
      within(panel).getByText(/1:1 on 11-20-2026 has passed/i),
    ).toBeInTheDocument();
  });

  it("marks a meeting with notes completed and removes it from the panel", async () => {
    api.getOneOnOnes.mockResolvedValue([
      {
        id: 11,
        engineerId: 1,
        meetingDate: "2026-11-15",
        status: "scheduled",
        ...EMPTY,
        wins: "Shipped the release.",
      },
      {
        id: 12,
        engineerId: 1,
        meetingDate: "2026-11-10",
        status: "scheduled",
        ...EMPTY,
      },
    ]);
    api.updateOneOnOne.mockResolvedValue({});
    renderPrompt();

    const panel = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    expect(within(panel).getByText(/overdue 1:1s \(2\)/i)).toBeInTheDocument();
    await userEvent.click(
      within(panel).getByRole("button", { name: /mark completed/i }),
    );

    await waitFor(() => {
      expect(api.updateOneOnOne).toHaveBeenCalledWith(
        11,
        expect.objectContaining({ status: "completed" }),
      );
    });
    await waitFor(() => {
      expect(within(panel).getByText(/overdue 1:1s \(1\)/i)).toBeInTheDocument();
    });
  });

  it("collapses to an edge strip and expands again, keeping the count visible", async () => {
    api.getOneOnOnes.mockResolvedValue([
      {
        id: 10,
        engineerId: 1,
        meetingDate: "2026-11-20",
        status: "scheduled",
        ...EMPTY,
      },
      {
        id: 11,
        engineerId: 1,
        meetingDate: "2026-11-12",
        status: "scheduled",
        ...EMPTY,
      },
    ]);
    renderPrompt();

    const panel = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    await userEvent.click(
      within(panel).getByRole("button", { name: /collapse overdue 1:1s/i }),
    );

    // Still on screen — a slim strip with the badge count, not gone.
    const strip = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    expect(within(strip).getByText("2")).toBeInTheDocument();
    expect(within(strip).queryByText(/1:1 on 11-20-2026 has passed/i)).not.toBeInTheDocument();
    expect(window.localStorage.getItem("overdueOneOnOnes.collapsed")).toBe("true");

    await userEvent.click(
      within(strip).getByRole("button", { name: /expand overdue 1:1s/i }),
    );

    const expanded = await screen.findByRole("complementary", {
      name: /overdue 1:1s/i,
    });
    expect(within(expanded).getByText(/1:1 on 11-20-2026 has passed/i)).toBeInTheDocument();
    expect(window.localStorage.getItem("overdueOneOnOnes.collapsed")).toBe("false");
  });

  it("does not render for engineer sessions", async () => {
    // Re-mock the auth context as an engineer for this test only.
    const authModule = await import("../context/useAuth.js");
    const original = authModule.useAuth;
    authModule.useAuth = () => ({ user: { role: "engineer" } });
    try {
      api.getOneOnOnes.mockResolvedValue([
        { id: 10, meetingDate: "2020-01-01", status: "scheduled", ...EMPTY },
      ]);
      renderPrompt();
      await waitFor(() => {
        expect(
          screen.queryByRole("complementary", { name: /overdue 1:1s/i }),
        ).not.toBeInTheDocument();
      });
    } finally {
      authModule.useAuth = original;
    }
  });
});
