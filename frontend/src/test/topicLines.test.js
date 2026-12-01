import { describe, expect, it } from "vitest";

import {
  parseTopicLines,
  formatTopicLines,
} from "../components/topicLines.js";

describe("parseTopicLines", () => {
  it("parses open and addressed markers", () => {
    expect(
      parseTopicLines("[ ] Discuss MRE scope\n[x] Review Italy test plan"),
    ).toEqual([
      { text: "Discuss MRE scope", addressed: false },
      { text: "Review Italy test plan", addressed: true },
    ]);
  });

  it("accepts uppercase X markers", () => {
    expect(parseTopicLines("[X] Done already")).toEqual([
      { text: "Done already", addressed: true },
    ]);
  });

  it("treats bare legacy lines as open topics", () => {
    expect(parseTopicLines("plain line\nanother plain line")).toEqual([
      { text: "plain line", addressed: false },
      { text: "another plain line", addressed: false },
    ]);
  });

  it("ignores blank lines and trims whitespace, including spaced markers", () => {
    expect(parseTopicLines("  \n  topic a  \n\n[ x ] topic b\n")).toEqual([
      { text: "topic a", addressed: false },
      { text: "topic b", addressed: true },
    ]);
  });

  it("handles empty and null input", () => {
    expect(parseTopicLines("")).toEqual([]);
    expect(parseTopicLines(null)).toEqual([]);
  });
});

describe("formatTopicLines", () => {
  it("serializes back to the marker format", () => {
    expect(
      formatTopicLines([
        { text: "Discuss MRE scope", addressed: false },
        { text: "Review Italy test plan", addressed: true },
      ]),
    ).toBe("[ ] Discuss MRE scope\n[x] Review Italy test plan");
  });

  it("round-trips through parse", () => {
    const original = "[ ] One\n[x] Two\nThree (legacy)";
    expect(formatTopicLines(parseTopicLines(original))).toBe(
      "[ ] One\n[x] Two\n[ ] Three (legacy)",
    );
  });
});
