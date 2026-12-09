import { describe, expect, it, vi } from "vitest";
import type { AppNotification } from "@/lib/api";
import { displayNotification, notificationTimeAgo } from "./notification-display";

const oldWeekly = {
  category: "weekly_prep",
  title: "Weekly Review Queued",
  body: "OpenTutor queued your weekly review task. Approve or inspect it from the activity panel once it starts.",
} as AppNotification;

describe("notification display", () => {
  it("shows historical weekly reminders in Chinese", () => {
    expect(displayNotification(oldWeekly)).toEqual({
      title: "每周复习已安排",
      body: "本周复习任务已加入学习活动。任务开始后可查看安排并确认。",
    });
  });

  it("keeps unrelated content while replacing an old product name", () => {
    const notification = { title: "OpenTutor update", body: "From OpenTutor", category: "system" } as AppNotification;
    expect(displayNotification(notification)).toEqual({ title: "Lumate update", body: "From Lumate" });
  });

  it("uses readable Chinese relative time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T03:00:00Z"));
    expect(notificationTimeAgo("2026-12-08T03:00:00Z")).toBe("1 天前");
    expect(notificationTimeAgo("invalid")).toBe("");
    vi.useRealTimers();
  });
});
