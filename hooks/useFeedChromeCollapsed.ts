import { useFeatureFlags } from '@/lib/featureFlags';
import { useFeedActionRailStore } from '@/lib/feedActionRailStore';

/** True when compact rail is collapsed — hide top tabs, bottom metadata, and action buttons. */
export function useFeedChromeCollapsed(): boolean {
  const compactEnabled = useFeatureFlags((s) => s.feedCompactActionRail);
  const expanded = useFeedActionRailStore((s) => s.expanded);
  return compactEnabled && !expanded;
}
