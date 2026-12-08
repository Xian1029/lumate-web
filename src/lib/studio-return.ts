export type StudioReturnContext = { launchId: string; courseId: string; chapterId: string };
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function validStudioContext(x: unknown): x is StudioReturnContext {
  const c = x as StudioReturnContext | null;
  return !!c && [c.launchId, c.courseId, c.chapterId].every(v => typeof v === 'string' && uuid.test(v));
}
export function studioCourseHref(c: StudioReturnContext) {
  return `/course/${c.courseId}?node=${encodeURIComponent(c.chapterId)}&studio_launch=${encodeURIComponent(c.launchId)}`;
}
