import type { QueryClient } from '@tanstack/react-query';
import { themePackEntitlementKeys } from '@/hooks/useThemePackEntitlements';
import { shopKeys } from '@/lib/shop/queryKeys';

/** Refetch client caches after a theme pack unlock (IAP, admin grant, restore). */
export async function refreshThemePackUnlockCaches(
  queryClient: QueryClient,
  userId: string | undefined,
): Promise<void> {
  if (!userId) return;
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: themePackEntitlementKeys.owned(userId) }),
    queryClient.invalidateQueries({ queryKey: shopKeys.inventory(userId) }),
    queryClient.invalidateQueries({ queryKey: ['shop', 'themePackItem'] }),
  ]);
}
