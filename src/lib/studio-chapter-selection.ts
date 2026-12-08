/** Resolve the chapter used for Studio resources in the course workspace.
 *
 * A `?node=` URL parameter is an initial deep link. Once that selection has
 * been copied into workspace state, later user selections must take priority
 * even while the original query parameter remains in the address bar.
 */
export function resolveStudioChapterId(input: {
  requestedNodeId: string | null;
  initializedRequestId: string | null;
  selectedNodeId: string | null;
  selectedNodeIsInCourse: boolean;
}): string | null {
  const { requestedNodeId, initializedRequestId, selectedNodeId, selectedNodeIsInCourse } = input;
  if (requestedNodeId && initializedRequestId !== requestedNodeId) return requestedNodeId;
  if (selectedNodeId && selectedNodeIsInCourse) return selectedNodeId;
  return requestedNodeId;
}
