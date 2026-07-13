# Border performance (PulseVerse)

Premium animated borders are a monetization pillar — they must stay visually impressive while respecting scroll and visibility lifecycle.

## Policy engine

`lib/borders/resolveBorderMotion.ts` is the single resolver for **animated overlay layers** (confetti, fireworks, emerald pulse, June leaderboard FX). The static raster PNG ring from `resolvePulseRingRaster()` always renders; motion is gated separately.

### Inputs

| Prop | Meaning |
|------|---------|
| `priority` | Surface class (`feed-active`, `feed-inactive`, `profile-header`, …) |
| `isActive` | Feed: current snapped page |
| `isVisible` | Row on screen |
| `isScrolling` | Parent scroll finger moving |
| `pauseMotion` | Hard pause (governor / caller) |
| `reducedMotion` | OS accessibility |
| `headerVisible` | My Pulse avatar band still on screen |
| `previewMode` | Shop / customize — always full |

### Behavior

| Surface | Idle + visible | Fast scroll | Offscreen / inactive |
|---------|----------------|-------------|----------------------|
| Feed active page | Full motion (slightly lower density on compact rail avatars) | Static raster | Static raster |
| Feed inactive neighbor | Static raster | Static raster | Static raster |
| Profile header | Full motion | Lite motion | Static raster |
| Shop preview | Full motion | Full motion | N/A |

Types: `lib/borders/borderPerformanceTypes.ts`

## Wiring

- `AvatarDisplay` — passes `motionPriority`, `motionActive`, `isScrolling`, `headerVisible`, `debugInstanceId`
- `FeedActionRail` — `borderMotionActive={isActive}`; scroll pause via `useFeedScrollMotionPause(isActive)` inside `VideoFeedPost`
- `lib/feed/feedScrollMotion.ts` — pub/sub scroll state; **not** in FlatList `extraData`
- `BorderedAvatar` — forwards `priority`, `isVisible`, `pauseMotion`
- My Pulse — `useScrollInteractionGate()` + header visibility scroll offset; hero overlays deferred via `InteractionManager.runAfterInteractions`

## Dev diagnostics

`lib/perf/performanceDebug.ts` + `hooks/useRenderCountDebug.ts`

- On by default in `__DEV__`
- Disable: `EXPO_PUBLIC_PERF_DEBUG=0`
- Tags: `[perfDebug]` in Metro / Safari Web Inspector
- Instance IDs include post/profile ids, e.g. `feed-active:40:<postId>`, `profile-header:88:<userId>`, `video-post:<postId>`
- Tracks render counts, slow renders (>12ms), simultaneous border animations, active feed videos

## Asset guidelines

- Every shop border ships a **static raster** for list surfaces
- Optional lite/full animation assets — list surfaces fall back to static when motion is paused
- Do not remove retired borders from inventory; see `.cursor/rules/border-retirement.mdc`
