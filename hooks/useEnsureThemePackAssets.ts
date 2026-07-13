import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { shopKeys } from '@/lib/shop/queryKeys';
import { themePackEntitlementsService } from '@/services/supabase/themePackEntitlements';
import type { ThemePackKey } from '@/theme/themePacks';

/**
 * Idempotent server sync — entitled users who are missing the pack border in
 * `user_inventory` get the row created so Customize / My Borders can equip it.
 */
export function useEnsureThemePackAssets(
  userId: string | undefined,
  ownedPackKeys: readonly ThemePackKey[],
) {
  const queryClient = useQueryClient();
  const syncedRef = useRef<Set<ThemePackKey>>(new Set());

  useEffect(() => {
    if (!userId || ownedPackKeys.length === 0) return;

    for (const packKey of ownedPackKeys) {
      if (syncedRef.current.has(packKey)) continue;
      syncedRef.current.add(packKey);
      void themePackEntitlementsService.ensureThemePackAssets(packKey).then((r) => {
        if (r.ok && r.borderSynced) {
          void queryClient.invalidateQueries({ queryKey: shopKeys.inventory(userId) });
        }
      });
    }
  }, [userId, ownedPackKeys, queryClient]);
}
