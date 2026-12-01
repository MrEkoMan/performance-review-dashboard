import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

function renderPrompt() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <OverdueOneOnOnePrompt />
      </ToastProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getEngineers.mockResolvedValue([
    { id: 1, name: "A", archived: false },
    { id: 2, name: "B", archived: true },
  ]);
  api.getOneOnOnes.mockResolvedValue([]);
});

describe("OverdueOneOnOnePrompt", () => {
  it("does not render when no scheduled 1:1 is in the past", async () => {
    api.getOneOnOnes.mockResolvedValue([
      { id: 10, meetingDate: "2099-01-01", status: "scheduled", ...EMPTY },
    ]);
    renderPrompt();
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("prompts for a past scheduled meeting and offers all three actions when notes are missing", async () => {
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
        ]);
      }
      return Promise.resolve([]);
    });
    renderPrompt();

    expect(
      await screen.findByText(/1:1 on 2026-11-20 has passed/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/no notes recorded/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /remind me later/i }));
    expect(screen.getByRole("button", { name: /enter notes/i }));
    // Without notes there is nothing to confirm — no mark-completed action.
    expect(
      screen.queryByRole("button", { name: /mark completed/i }),
    ).not.toBeInTheDocument();
  });

  it("offers mark-completed when the overdue meeting has notes and persists the status", async () => {
    api.getOneOnOnes.mockResolvedValue([
      {
        id: 11,
        engineerId: 1,
        meetingDate: "2026-11-15",
        status: "scheduled",
        ...EMPTY,
        wins: "Shipped the release.",
      },
    ]);
    api.updateOneOnOne.mockResolvedValue({});
    renderPrompt();

    const button = await screen.findByRole("button", {
      name: /mark completed/i,
    });
    await userEvent.click(button);

    await waitFor(() => {
      expect(api.updateOneOnOne).toHaveBeenCalledWith(
        11,
        expect.objectContaining({ status: "completed" }),
      );
    });
    // Marking the last overdue meeting closes the prompt.
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("advances to the next overdue meeting after deciding, and closes after the last", async () => {
    api.getOneOnOnes.mockResolvedValue([
      {
        id: 10,
        engineerId: 1,
        meetingDate: "2026-11-10",
        status: "scheduled",
        ...EMPTY,
        wins: "Has notes",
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

    // First prompt: oldest meeting (11-10), has notes.
    expect(await screen.findByText(/1:1 on 2026-11-10 has passed/i));
    await userEvent.click(screen.getByRole("button", { name: /remind me later/i }));

    // Second prompt: the remaining overdue meeting (11-12), no notes.
    expect(await screen.findByText(/1:1 on 2026-11-12 has passed/i));
    await userEvent.click(screen.getByRole("button", { name: /remind me later/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    // Nothing was persisted by remind-later decisions.
    expect(api.updateOneOnOne).not.toHaveBeenCalled();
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
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    } finally {
      authModule.useAuth = original;
    }
  });
});
