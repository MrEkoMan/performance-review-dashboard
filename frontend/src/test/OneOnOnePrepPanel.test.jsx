import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import OneOnOnePrepPanel from "../components/OneOnOnePrepPanel.jsx";
import * as api from "../api/performanceApi.js";

vi.mock("../api/performanceApi.js", () => ({
  createAIAnalysis: vi.fn(),
  createOneOnOne: vi.fn(),
  deleteAIAnalysis: vi.fn(),
  getAIAnalyses: vi.fn(),
  getAIProviders: vi.fn(),
  getOneOnOnes: vi.fn(),
  updateOneOnOne: vi.fn(),
}));

function renderPanel(props = {}) {
  return render(
    <MemoryRouter>
      <OneOnOnePrepPanel
        engineerId={1}
        meetings={props.meetings ?? [MEETING]}
        {...props}
      />
    </MemoryRouter>,
  );
}

const PROVIDERS = [{ provider: "openai", model: "gpt-test", enabled: true }];

const BRIEF = [
  "## Recent Accomplishments",
  "Shipped the release pipeline.",
  "",
  "## Suggested Questions",
  "- How is the release pipeline delegation going?",
  "2. Is the on-call workload sustainable?",
  "",
  "Evidence caveats: goals and follow-ups are empty.",
].join("\n");

const MEETING = {
  id: 11,
  meetingDate: "2030-01-15",
  status: "scheduled",
  managerTopics: "Existing topic",
};

beforeEach(() => {
  vi.clearAllMocks();
  api.getAIProviders.mockResolvedValue(PROVIDERS);
  api.getAIAnalyses.mockResolvedValue([]);
});

describe("OneOnOnePrepPanel", () => {
  it("renders the generate button above the provider selector", async () => {
    renderPanel();
    const generate = await screen.findByRole("button", {
      name: /generate prep brief/i,
    });
    const providerLabel = screen.getByText("Provider");
    expect(generate.compareDocumentPosition(providerLabel) &
      Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the configure-provider empty state when none are enabled", async () => {
    api.getAIProviders.mockResolvedValue([]);
    renderPanel();
    expect(
      await screen.findByText(/no ai provider is enabled/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /generate prep brief/i }),
    ).not.toBeInTheDocument();
  });

  it("generates a brief and parses only genuine list items as questions", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      model: "gpt-test",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    renderPanel();

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );

    await waitFor(() => {
      expect(api.createAIAnalysis).toHaveBeenCalledWith(1, {
        provider: "openai",
        kind: "one_on_one_prep",
      });
    });

    // Bullet and numbered questions are selectable; the prose caveat is not
    // rendered as a checkbox — only two checkboxes exist at all.
    const checkboxes = await screen.findAllByRole("checkbox");
    expect(checkboxes).toHaveLength(2);
  });

  it("adds checked questions to a scheduled 1:1's manager topics", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.updateOneOnOne.mockResolvedValue({});
    renderPanel();

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    const checkboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(checkboxes[0]);

    await userEvent.click(
      screen.getByRole("button", { name: /add 1 question to manager topics/i }),
    );

    await waitFor(() => {
      expect(api.updateOneOnOne).toHaveBeenCalledWith(11, expect.anything());
    });
    const [, payload] = api.updateOneOnOne.mock.calls[0];
    // Appended questions carry the "[ ]" marker so the 1:1 panel can track
    // addressed state; the manager's pre-existing topics are normalized into
    // the same marker format so the whole list stays consistent.
    expect(payload.managerTopics).toBe(
      "[ ] Existing topic\n[ ] How is the release pipeline delegation going?",
    );
  });

  it("offers to schedule a 1:1 when none is scheduled and creates it", async () => {
    // No scheduled meetings — only a completed one, passed as the prop.

    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.createOneOnOne.mockResolvedValue({
      id: 13,
      meetingDate: "2026-11-20",
      status: "scheduled",
    });
    const onMeetingCreated = vi.fn();
    renderPanel({
      meetings: [{ id: 12, meetingDate: "2026-01-01", status: "completed" }],
      onMeetingChanged: onMeetingCreated,
    });

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    const checkboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(checkboxes[1]);

    // The scheduled-meeting dropdown is replaced by the date-plus-create flow.
    expect(
      screen.queryByLabelText(/add to 1:1/i),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", {
        name: /schedule 1:1 and add 1 question/i,
      }),
    );

    await waitFor(() => {
      expect(api.createOneOnOne).toHaveBeenCalledWith(1, {
        meetingDate: expect.any(String),
        status: "scheduled",
        managerTopics: "[ ] Is the on-call workload sustainable?",
      });
    });
    await waitFor(() => {
      expect(onMeetingCreated).toHaveBeenCalled();
    });
  });

  it("appends to existing topics rather than overwriting them", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.updateOneOnOne.mockResolvedValue({});
    renderPanel();

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    const checkboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(checkboxes[0]);
    await userEvent.click(checkboxes[1]);

    await userEvent.click(
      screen.getByRole("button", { name: /add 2 questions to manager topics/i }),
    );

    await waitFor(() => {
      expect(api.updateOneOnOne).toHaveBeenCalled();
    });
    const [, payload] = api.updateOneOnOne.mock.calls[0];
    expect(payload.managerTopics).toBe(
      "[ ] Existing topic\n[ ] How is the release pipeline delegation going?\n[ ] Is the on-call workload sustainable?",
    );
  });

  it("clears the checkbox selection after adding to a meeting", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.updateOneOnOne.mockResolvedValue({});
    renderPanel();

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    const checkboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(checkboxes[0]);
    await userEvent.click(
      screen.getByRole("button", { name: /add 1 question to manager topics/i }),
    );

    await waitFor(() => {
      expect(api.updateOneOnOne).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("button", {
          name: /add \d+ questions? to manager topics/i,
        }),
      ).not.toBeInTheDocument();
    });
  });

  it("notifies the page after adding questions so the 1:1 panel updates live", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.updateOneOnOne.mockResolvedValue({});
    const onMeetingChanged = vi.fn().mockResolvedValue({});
    renderPanel({ onMeetingChanged });

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    const checkboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(checkboxes[0]);
    await userEvent.click(
      screen.getByRole("button", { name: /add 1 question to manager topics/i }),
    );

    await waitFor(() => {
      expect(onMeetingChanged).toHaveBeenCalledTimes(1);
    });
  });

  it("notifies the page after scheduling a meeting from the prep panel", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.createOneOnOne.mockResolvedValue({
      id: 13,
      meetingDate: "2026-11-20",
      status: "scheduled",
    });
    const onMeetingChanged = vi.fn().mockResolvedValue({});
    renderPanel({
      meetings: [{ id: 12, meetingDate: "2026-01-01", status: "completed" }],
      onMeetingChanged,
    });

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    const checkboxes = await screen.findAllByRole("checkbox");
    await userEvent.click(checkboxes[0]);
    await userEvent.click(
      screen.getByRole("button", { name: /schedule 1:1 and add 1 question/i }),
    );

    await waitFor(() => {
      expect(onMeetingChanged).toHaveBeenCalledTimes(1);
    });
  });

  it("shows an error when generation fails", async () => {
    api.createAIAnalysis.mockRejectedValue(new Error("provider down"));
    renderPanel();

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );

    expect(await screen.findByText(/error: provider down/i)).toBeInTheDocument();
  });

  it("removes a saved prep brief without asking for confirmation", async () => {
    api.createAIAnalysis.mockResolvedValue({
      id: 5,
      provider: "openai",
      createdAt: "2026-11-12T10:00:00Z",
      outputMarkdown: BRIEF,
    });
    api.deleteAIAnalysis.mockResolvedValue({});
    const confirmSpy = vi.spyOn(window, "confirm");
    renderPanel();

    await userEvent.click(
      await screen.findByRole("button", { name: /generate prep brief/i }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: /delete prep brief/i }),
    );

    await waitFor(() => {
      expect(api.deleteAIAnalysis).toHaveBeenCalledWith(5);
    });
    expect(confirmSpy).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
});
