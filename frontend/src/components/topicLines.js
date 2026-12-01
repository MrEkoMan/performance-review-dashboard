// Shared helpers for manager-topic lists stored as plain text with GitHub
// task-list markers. Each line is either "[ ] topic" (open) or "[x] topic"
// (addressed); bare lines (no marker) are treated as open.
//
// The 1:1 prep panel seeds its suggested questions into a meeting in this
// format, and the 1:1 history panel renders each line with a click-to-toggle
// checkbox so a manager can mark topics as addressed over time.

export function parseTopicLines(managerTopics) {
  return (managerTopics || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const open = line.match(/^\[\s*([xX])?\s*\]\s*(.*)$/);
      if (open) {
        return {
          text: open[2].trim(),
          addressed: Boolean(open[1]),
        };
      }
      return { text: line, addressed: false };
    });
}

export function formatTopicLines(topics) {
  return topics
    .map((topic) => `${topic.addressed ? "[x] " : "[ ] "}${topic.text}`)
    .join("\n");
}

// Serializes manager topics for storage: keeps the marker format when the
// existing content already uses it, otherwise stores plain lines (legacy
// topics stay plain until a marker is added by a toggle or the prep panel).
export function serializeTopics(parsedTopics) {
  return formatTopicLines(parsedTopics);
}
