import { supabase } from '@/lib/supabase';
import type { ThemePackKey } from '@/theme/themePacks';

export type ThemePackEntitlementRow = {
  packKey: ThemePackKey;
  grantedAt: string;
};

export const themePackEntitlementsService = {
  async listOwned(userId: string): Promise<ThemePackEntitlementRow[]> {
    if (!userId) return [];
    const { data, error } = await (supabase.from('user_theme_pack_entitlements' as 'profiles') as any)
      .select('pack_key, granted_at')
      .eq('user_id', userId);

    if (error || !data?.length) {
      if (__DEV__ && error) console.warn('[themePackEntitlements.listOwned]', error.message);
      return [];
    }

    return (data ?? []).map((row: { pack_key: string; granted_at?: string | null }) => ({
      packKey: row.pack_key as ThemePackKey,
      grantedAt: String(row.granted_at ?? ''),
    }));
  },

  /** Staff admin QA — server entitlement + border + theme (not device preview). */
  async adminGrantThemePack(
    userId: string,
    packKey: ThemePackKey = 'theme_pack_retro_80s',
  ): Promise<{ ok: boolean; alreadyOwned?: boolean; error?: string }> {
    if (!userId) return { ok: false, error: 'not_signed_in' };
    // RPC lands in migration 318 — regenerate database.types when synced.
    const { data, error } = await (supabase as any).rpc('economy_admin_grant_theme_pack', {
      p_user_id: userId,
      p_pack_key: packKey,
      p_note: 'In-app admin QA grant',
    });

    if (error) {
      if (__DEV__) console.warn('[themePackEntitlements.adminGrantThemePack]', error.message);
      return { ok: false, error: error.message };
    }

    const row = data as { ok?: boolean; already_owned?: boolean } | null;
    return { ok: row?.ok === true, alreadyOwned: row?.already_owned === true };
  },

  /** Idempotent — creates pack border inventory when entitlement exists but row is missing. */
  async ensureThemePackAssets(
    packKey: ThemePackKey = 'theme_pack_retro_80s',
  ): Promise<{ ok: boolean; borderSynced?: boolean; error?: string }> {
    const { data, error } = await (supabase as any).rpc('economy_ensure_theme_pack_assets', {
      p_pack_key: packKey,
    });

    if (error) {
      if (__DEV__) console.warn('[themePackEntitlements.ensureThemePackAssets]', error.message);
      return { ok: false, error: error.message };
    }

    const row = data as { ok?: boolean; border_synced?: boolean; error?: string } | null;
    if (row?.ok !== true) {
      return { ok: false, error: row?.error ?? 'sync_failed' };
    }
    return { ok: true, borderSynced: row.border_synced === true };
  },
};
