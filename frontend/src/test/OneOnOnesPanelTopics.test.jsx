import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import OneOnOnesPanel from "../components/OneOnOnesPanel.jsx";

const MEETING = {
  id: 21,
  meetingDate: "2026-11-20",
  status: "scheduled",
  wins: "",
  challenges: "",
  careerDiscussion: "",
  feedback: "",
  managerTopics: "[ ] Discuss MRE scope\n[x] Review Italy test plan",
  engineerTopics: "",
  privateManagerNotes: "",
  sharedNotes: "",
  followUpDate: "",
};

function renderPanel(props = {}) {
  return render(
    <OneOnOnesPanel meetings={[MEETING]} {...props} />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("OneOnOnesPanel manager topic checkboxes", () => {
  it("renders each topic line with its addressed state", () => {
    renderPanel({ onUpdate: vi.fn() });

    const openCheckbox = screen.getByRole("checkbox", {
      name: /mark "Discuss MRE scope" as addressed/i,
    });
    const doneCheckbox = screen.getByRole("checkbox", {
      name: /mark "Review Italy test plan" as addressed/i,
    });
    expect(openCheckbox).not.toBeChecked();
    expect(doneCheckbox).toBeChecked();
  });

  it("persists the flipped marker when a topic is toggled", async () => {
    const onUpdate = vi.fn().mockResolvedValue({});
    renderPanel({ onUpdate });

    await userEvent.click(
      screen.getByRole("checkbox", {
        name: /mark "Discuss MRE scope" as addressed/i,
      }),
    );

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        21,
        expect.objectContaining({
          managerTopics: "[x] Discuss MRE scope\n[x] Review Italy test plan",
        }),
      );
    });
  });

  it("toggles without asking for confirmation", async () => {
    const onUpdate = vi.fn().mockResolvedValue({});
    const confirmSpy = vi.spyOn(window, "confirm");
    renderPanel({ onUpdate });

    await userEvent.click(
      screen.getByRole("checkbox", {
        name: /mark "Discuss MRE scope" as addressed/i,
      }),
    );

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalled();
    });
    expect(confirmSpy).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it("leaves legacy plain-line topics alone but toggleable", async () => {
    const onUpdate = vi.fn().mockResolvedValue({});
    renderPanel({
      onUpdate,
      meetings: [
        { ...MEETING, managerTopics: "Discuss MRE scope" },
      ],
    });

    const checkbox = screen.getByRole("checkbox", {
      name: /mark "Discuss MRE scope" as addressed/i,
    });
    expect(checkbox).not.toBeChecked();
    await userEvent.click(checkbox);

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        21,
        expect.objectContaining({
          managerTopics: "[x] Discuss MRE scope",
        }),
      );
    });
  });

  it("renders plain text instead of checkboxes in read-only mode", () => {
    renderPanel({ readOnly: true, onUpdate: vi.fn() });
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    // The raw marker format is shown verbatim in read-only view.
    expect(screen.getByText(/\[ \] Discuss MRE scope/)).toBeInTheDocument();
  });
});

describe("OneOnOnesPanel record-as-follow-up", () => {
  it("offers record-as-follow-up only for open topics when enabled", () => {
    renderPanel({ onUpdate: vi.fn(), onFollowUp: vi.fn() });

    expect(
      screen.getAllByRole("button", { name: /record as follow-up/i }),
    ).toHaveLength(1);
  });

  it("hides the action when no follow-up handler is provided", () => {
    renderPanel({ onUpdate: vi.fn() });
    expect(
      screen.queryByRole("button", { name: /record as follow-up/i }),
    ).not.toBeInTheDocument();
  });

  it("creates a follow-up linked to the 1:1 with the topic text", async () => {
    const onFollowUp = vi.fn().mockResolvedValue({});
    renderPanel({ onUpdate: vi.fn(), onFollowUp });

    await userEvent.click(
      screen.getByRole("button", { name: /record as follow-up/i }),
    );

    await waitFor(() => {
      expect(onFollowUp).toHaveBeenCalledWith({
        sourceType: "one_on_one",
        sourceId: 21,
        description: "Discuss MRE scope",
        owner: "Manager",
        status: "open",
        priority: "medium",
        dueDate: "",
        notes: "From the 1:1 on 2026-11-20.",
      });
    });
  });

  it("carries the meeting follow-up date as the follow-up due date", async () => {
    const onFollowUp = vi.fn().mockResolvedValue({});
    renderPanel({
      onUpdate: vi.fn(),
      onFollowUp,
      meetings: [{ ...MEETING, followUpDate: "2026-12-01" }],
    });

    await userEvent.click(
      screen.getByRole("button", { name: /record as follow-up/i }),
    );

    await waitFor(() => {
      expect(onFollowUp).toHaveBeenCalledWith(
        expect.objectContaining({ dueDate: "2026-12-01" }),
      );
    });
  });

  it("shows an error when the follow-up creation fails", async () => {
    const onFollowUp = vi.fn().mockRejectedValue(new Error("bad request"));
    renderPanel({ onUpdate: vi.fn(), onFollowUp });

    await userEvent.click(
      screen.getByRole("button", { name: /record as follow-up/i }),
    );

    expect(await screen.findByText(/error: bad request/i)).toBeInTheDocument();
  });
});
