import { useEffect, useState } from 'react';
import {
  getFeedScrollMotion,
  subscribeFeedScrollMotion,
} from '@/lib/feed/feedScrollMotion';

/**
 * True when this Feed cell is active and the list is scrolling.
 * Inactive cells never subscribe — scroll start/stop does not re-render them.
 */
export function useFeedScrollMotionPause(isActive: boolean): boolean {
  const [pauseBorderMotion, setPauseBorderMotion] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setPauseBorderMotion(false);
      return;
    }

    setPauseBorderMotion(getFeedScrollMotion());
    return subscribeFeedScrollMotion(setPauseBorderMotion);
  }, [isActive]);

  return pauseBorderMotion;
}
