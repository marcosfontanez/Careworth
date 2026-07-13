import type { PulseAvatarRingStyle } from '@/components/profile/AvatarBuilder';

export type PodiumRasterTier = 'gold' | 'silver' | 'bronze';

/** Minimal frame style so June podium FX policy can run on leaderboard avatars. */
export function podiumPrizePulseFrame(tier: PodiumRasterTier): PulseAvatarRingStyle {
  return {
    ringColor: '#FFFFFF',
    glowColor: '#FFFFFF',
    prizeTier: tier,
    slug: undefined,
  };
}
