import { describe, expect, it } from "vitest";
import { resolveStudioChapterId } from "./studio-chapter-selection";

describe("resolveStudioChapterId", () => {
  it("uses the requested chapter while a deep link is being applied", () => {
    expect(resolveStudioChapterId({
      requestedNodeId: "positive-negative-zero",
      initializedRequestId: null,
      selectedNodeId: "previous-section",
      selectedNodeIsInCourse: true,
    })).toBe("positive-negative-zero");
  });

  it("uses the currently selected section after the deep link is initialized", () => {
    expect(resolveStudioChapterId({
      requestedNodeId: "positive-negative-zero",
      initializedRequestId: "positive-negative-zero",
      selectedNodeId: "rational-number-comparison",
      selectedNodeIsInCourse: true,
    })).toBe("rational-number-comparison");
  });

  it("does not use a stale selection from another course", () => {
    expect(resolveStudioChapterId({
      requestedNodeId: null,
      initializedRequestId: null,
      selectedNodeId: "another-course-section",
      selectedNodeIsInCourse: false,
    })).toBeNull();
  });
});
