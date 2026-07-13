import type { PermissionResponse } from 'expo-camera';

export type MediaPermissionKind = 'camera' | 'microphone';

/** Alias used by live broadcast code paths. */
export type LiveBroadcastPermissionKind = MediaPermissionKind;

export type MediaPermissionPhase = 'granted' | 'requestable' | 'blocked';

export type MediaPermissionSnapshot = {
  response: PermissionResponse;
  phase: MediaPermissionPhase;
};

export type LiveBroadcastPermissionState = {
  camera: PermissionResponse;
  microphone: PermissionResponse;
  allGranted: boolean;
  missing: MediaPermissionKind[];
  blocked: MediaPermissionKind[];
  requestable: MediaPermissionKind[];
};

export function mediaPermissionPhase(res: PermissionResponse): MediaPermissionPhase {
  if (res.granted) return 'granted';
  if (res.status === 'denied' && res.canAskAgain === false) return 'blocked';
  if (res.status === 'undetermined' || res.canAskAgain !== false) return 'requestable';
  return 'blocked';
}

export function normalizeLiveBroadcastPermissions(
  camera: PermissionResponse,
  microphone: PermissionResponse,
): LiveBroadcastPermissionState {
  const missing: MediaPermissionKind[] = [];
  const blocked: MediaPermissionKind[] = [];
  const requestable: MediaPermissionKind[] = [];

  const inspect = (kind: MediaPermissionKind, res: PermissionResponse) => {
    const phase = mediaPermissionPhase(res);
    if (phase === 'granted') return;
    missing.push(kind);
    if (phase === 'blocked') blocked.push(kind);
    else requestable.push(kind);
  };

  inspect('camera', camera);
  inspect('microphone', microphone);

  return {
    camera,
    microphone,
    allGranted: missing.length === 0,
    missing,
    blocked,
    requestable,
  };
}

export function missingPermissionLabel(missing: MediaPermissionKind[]): string {
  const hasCamera = missing.includes('camera');
  const hasMic = missing.includes('microphone');
  if (hasCamera && hasMic) return 'Camera and Microphone';
  if (hasCamera) return 'Camera';
  if (hasMic) return 'Microphone';
  return 'Camera and Microphone';
}

export type MediaPermissionModalKind = MediaPermissionKind | 'camera_and_microphone';

export type MediaPermissionModalVariant = 'preprompt' | 'denied' | 'blocked';

export type MediaPermissionModalAction = 'continue' | 'not_now' | 'open_settings';

export type MediaPermissionModalCopy = {
  title: string;
  body: string;
  primaryLabel: string;
  secondaryLabel: string;
  showOpenSettings: boolean;
};

export function mediaPermissionModalCopy(
  variant: MediaPermissionModalVariant,
  kind: MediaPermissionModalKind,
): MediaPermissionModalCopy {
  if (kind === 'camera_and_microphone') {
    if (variant === 'preprompt') {
      return {
        title: 'Camera & Microphone Access',
        body:
          'PulseVerse uses your camera and microphone only when you go live or record videos. You can continue browsing without access.',
        primaryLabel: 'Continue',
        secondaryLabel: 'Not Now',
        showOpenSettings: false,
      };
    }
    if (variant === 'denied') {
      return {
        title: 'Camera & Microphone Access Was Not Enabled',
        body:
          'You can continue browsing PulseVerse. Camera and microphone access are only needed to go live or record videos.',
        primaryLabel: 'Not Now',
        secondaryLabel: 'Open Settings',
        showOpenSettings: true,
      };
    }
    return {
      title: 'Camera & Microphone Access Needed',
      body:
        'To go live or record videos, enable camera and microphone access for PulseVerse in Settings.',
      primaryLabel: 'Not Now',
      secondaryLabel: 'Open Settings',
      showOpenSettings: true,
    };
  }

  if (kind === 'microphone') {
    if (variant === 'preprompt') {
      return {
        title: 'Microphone Access',
        body:
          'PulseVerse uses your microphone only when you record videos or go live. You can continue browsing without microphone access.',
        primaryLabel: 'Continue',
        secondaryLabel: 'Not Now',
        showOpenSettings: false,
      };
    }
    if (variant === 'denied') {
      return {
        title: 'Microphone Access Was Not Enabled',
        body:
          'You can continue browsing PulseVerse. Microphone access is only needed to record videos or go live.',
        primaryLabel: 'Not Now',
        secondaryLabel: 'Open Settings',
        showOpenSettings: true,
      };
    }
    return {
      title: 'Microphone Access Needed',
      body: 'To record videos or go live, enable microphone access for PulseVerse in Settings.',
      primaryLabel: 'Not Now',
      secondaryLabel: 'Open Settings',
      showOpenSettings: true,
    };
  }

  if (variant === 'preprompt') {
    return {
      title: 'Camera Access',
      body:
        'PulseVerse uses your camera only when you record videos, take photos, or go live. You can continue browsing without camera access.',
      primaryLabel: 'Continue',
      secondaryLabel: 'Not Now',
      showOpenSettings: false,
    };
  }
  if (variant === 'denied') {
    return {
      title: 'Camera Access Was Not Enabled',
      body:
        'You can continue browsing PulseVerse. Camera access is only needed to record videos, take photos, or go live.',
      primaryLabel: 'Not Now',
      secondaryLabel: 'Open Settings',
      showOpenSettings: true,
    };
  }
  return {
    title: 'Camera Access Needed',
    body: 'To record videos, take photos, or go live, enable camera access for PulseVerse in Settings.',
    primaryLabel: 'Not Now',
    secondaryLabel: 'Open Settings',
    showOpenSettings: true,
  };
}
