import type { AppNotification } from "@/lib/api";

const OLD_WEEKLY_TITLE = "Weekly Review Queued";
const OLD_WEEKLY_BODY = "OpenTutor queued your weekly review task. Approve or inspect it from the activity panel once it starts.";

export function displayNotification(notification: AppNotification) {
  if (notification.category === "weekly_prep" && notification.title === OLD_WEEKLY_TITLE && notification.body === OLD_WEEKLY_BODY) {
    return {
      title: "每周复习已安排",
      body: "本周复习任务已加入学习活动。任务开始后可查看安排并确认。",
    };
  }
  return {
    title: notification.title.replaceAll("OpenTutor", "Lumate"),
    body: notification.body.replaceAll("OpenTutor", "Lumate"),
  };
}

export function notificationTimeAgo(iso: string | null): string {
  if (!iso) return "";
  const delta = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(delta)) return "";
  const minutes = Math.max(0, Math.floor(delta / 60_000));
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return `${Math.floor(hours / 24)} 天前`;
}
