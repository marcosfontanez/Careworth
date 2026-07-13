import type {
  BorderMotionLayerFlags,
  BorderRenderPriority,
  BorderVisualMode,
} from '@/lib/borders/borderPerformanceTypes';
import { isHeroBorderRenderPriority } from '@/lib/borders/borderPerformanceTypes';

/** Feed rail avatars (~40px photo) — still premium, slightly lower particle density. */
const FEED_COMPACT_OVERLAY_INTENSITY = 0.62;
/** Active feed page at idle — near-full celebration on the visible creator. */
const FEED_ACTIVE_OVERLAY_INTENSITY = 0.88;
/** Hero surfaces while scrolling — keep raster + gentle motion. */
const HERO_SCROLL_LITE_INTENSITY = 0.42;

export type ResolveBorderMotionInput = {
  priority?: BorderRenderPriority;
  outerBox: number;
  /** Feed cell / focused post — only the active page should animate in lists. */
  isActive?: boolean;
  /** Row is on screen (viewability). Offscreen → static raster only. */
  isVisible?: boolean;
  /** Parent scroll view finger is moving. */
  isScrolling?: boolean;
  /** Explicit pause from governor or caller. */
  pauseMotion?: boolean;
  /** OS / user reduced-motion preference. */
  reducedMotion?: boolean;
  /** Shop preview, customize, reward reveal — force full density. */
  previewMode?: boolean;
  /** Profile header scrolled off-screen on My Pulse. */
  headerVisible?: boolean;
};

export type ResolvedBorderMotion = BorderMotionLayerFlags & {
  /** Convenience alias — when true, overlay layers must not mount. */
  motionPaused: boolean;
};

const STATIC: ResolvedBorderMotion = {
  visualMode: 'static',
  motionPaused: true,
  showClassOf2026Overlay: false,
  showEmeraldRenewal: false,
  showGoldFireworks: false,
  showSilverBronzeSparkle: false,
  showProceduralFireworks: false,
  showJuneLeaderboardFx: false,
  showJulyLeaderboardFx: false,
  premiumOverlayIntensity: 0,
};

function withMotion(
  visualMode: BorderVisualMode,
  premiumOverlayIntensity: number,
  motionPaused: boolean,
): ResolvedBorderMotion {
  const animate = !motionPaused && premiumOverlayIntensity > 0;
  return {
    visualMode,
    motionPaused,
    premiumOverlayIntensity,
    showClassOf2026Overlay: animate,
    showEmeraldRenewal: animate,
    showGoldFireworks: animate,
    showSilverBronzeSparkle: animate,
    showProceduralFireworks: animate,
    showJuneLeaderboardFx: animate,
    showJulyLeaderboardFx: animate,
  };
}

/**
 * Shared lifecycle policy for premium border overlays.
 * Static raster PNG identity is always shown by {@link AvatarDisplay}; this
 * resolver only gates animated layers (confetti, fireworks, emerald pulse, etc.).
 */
export function resolveBorderMotion(input: ResolveBorderMotionInput): ResolvedBorderMotion {
  const {
    priority = 'default',
    outerBox,
    isActive = true,
    isVisible = true,
    isScrolling = false,
    pauseMotion = false,
    reducedMotion = false,
    previewMode = false,
    headerVisible = true,
  } = input;

  if (reducedMotion || pauseMotion || !isVisible) return STATIC;

  if (previewMode) {
    return withMotion('full', 1, false);
  }

  const feedSurface = priority === 'feed-active' || priority === 'feed-inactive';
  if (feedSurface) {
    if (priority === 'feed-inactive' || !isActive) return STATIC;
    if (isScrolling) return STATIC;
    const intensity =
      outerBox >= 56 ? FEED_ACTIVE_OVERLAY_INTENSITY : FEED_COMPACT_OVERLAY_INTENSITY;
    return withMotion('full', intensity, false);
  }

  if (isHeroBorderRenderPriority(priority)) {
    if (priority === 'profile-header' && !headerVisible) return STATIC;
    if (isScrolling) {
      return withMotion('lite', HERO_SCROLL_LITE_INTENSITY, false);
    }
    return withMotion('full', 1, false);
  }

  if (isScrolling) return STATIC;

  if (outerBox < 40) return STATIC;

  const lite = outerBox < 56;
  return withMotion(lite ? 'lite' : 'full', lite ? HERO_SCROLL_LITE_INTENSITY : 0.75, false);
}
