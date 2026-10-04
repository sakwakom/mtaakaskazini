/**
 * ViewTracker.tsx
 * Retired. Article views are now counted by PageTracker through the /hit endpoint (once
 * per visit). This empty component only keeps the existing import in the article page
 * working, so that page does not need to change.
 */
export function ViewTracker(props: { id: number | string }) {
  void props
  return null
}
