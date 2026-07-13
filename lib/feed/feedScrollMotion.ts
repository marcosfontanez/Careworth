/**
 * Feed vertical scroll motion — ref-backed pub/sub so only the active Feed cell
 * subscribes. Avoids putting `isScrolling` in FlatList `extraData`.
 */

type FeedScrollMotionListener = (isScrolling: boolean) => void;

let feedIsScrolling = false;
const listeners = new Set<FeedScrollMotionListener>();

export function getFeedScrollMotion(): boolean {
  return feedIsScrolling;
}

export function setFeedScrollMotion(next: boolean): void {
  if (next === feedIsScrolling) return;
  feedIsScrolling = next;
  listeners.forEach((listener) => listener(next));
}

export function subscribeFeedScrollMotion(listener: FeedScrollMotionListener): () => void {
  listeners.add(listener);
  listener(feedIsScrolling);
  return () => {
    listeners.delete(listener);
  };
}

export function resetFeedScrollMotion(): void {
  setFeedScrollMotion(false);
}
