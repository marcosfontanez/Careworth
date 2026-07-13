import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { themePackEntitlementsService } from '@/services/supabase/themePackEntitlements';
import type { ThemePackKey } from '@/theme/themePacks';

export const themePackEntitlementKeys = {
  owned: (userId: string | undefined) => ['themePackEntitlements', userId ?? ''] as const,
};

export function useThemePackEntitlements() {
  const { user } = useAuth();
  const userId = user?.id;

  const query = useQuery({
    queryKey: themePackEntitlementKeys.owned(userId),
    queryFn: () => themePackEntitlementsService.listOwned(userId!),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });

  const ownedPackKeys = query.data?.map((r) => r.packKey) ?? [];

  return {
    ownedPackKeys,
    isPackOwned: (packKey: ThemePackKey) => ownedPackKeys.includes(packKey),
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
