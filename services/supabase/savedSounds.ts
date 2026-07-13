import { supabase } from '@/lib/supabase';

export const savedSoundsService = {
  /** Recent saved source post ids (newest first) for sound pickers. */
  async listSourcePostIds(userId: string, limit = 20): Promise<string[]> {
    const { data, error } = await supabase
      .from('saved_sounds')
      .select('source_post_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(Math.min(Math.max(limit, 1), 50));

    if (error) {
      if (__DEV__) console.warn('[savedSounds.listSourcePostIds]', error.message);
      return [];
    }
    return (data ?? [])
      .map((r) => String(r.source_post_id ?? '').trim())
      .filter(Boolean);
  },

  async isSaved(userId: string, sourcePostId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('saved_sounds')
      .select('id')
      .eq('user_id', userId)
      .eq('source_post_id', sourcePostId)
      .maybeSingle();
    if (error) {
      if (__DEV__) console.warn('[savedSounds.isSaved]', error.message, error);
      return false;
    }
    return !!data;
  },

  /** Returns true if now saved, false if removed */
  async toggle(userId: string, sourcePostId: string): Promise<boolean> {
    const { data: existing } = await supabase
      .from('saved_sounds')
      .select('id')
      .eq('user_id', userId)
      .eq('source_post_id', sourcePostId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('saved_sounds').delete().eq('id', existing.id);
      if (error) throw new Error(error.message);
      return false;
    }

    const { error } = await supabase.from('saved_sounds').insert({
      user_id: userId,
      source_post_id: sourcePostId,
    });
    if (error) throw new Error(error.message);
    return true;
  },
};
