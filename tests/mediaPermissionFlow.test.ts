import { describe, expect, it } from 'vitest';
import {
  mediaPermissionModalCopy,
  mediaPermissionPhase,
  normalizeLiveBroadcastPermissions,
} from '@/lib/permissions/mediaPermissionTypes';
import type { PermissionResponse } from 'expo-camera';

function perm(partial: Partial<PermissionResponse> & Pick<PermissionResponse, 'granted'>): PermissionResponse {
  return {
    status: 'undetermined' as PermissionResponse['status'],
    canAskAgain: true,
    expires: 'never',
    ...partial,
  };
}

describe('mediaPermissionPhase', () => {
  it('treats granted as granted', () => {
    expect(mediaPermissionPhase(perm({ granted: true, status: 'granted' as PermissionResponse['status'] }))).toBe('granted');
  });

  it('treats iOS-style first deny as blocked', () => {
    expect(
      mediaPermissionPhase(perm({ granted: false, status: 'denied' as PermissionResponse['status'], canAskAgain: false })),
    ).toBe('blocked');
  });

  it('treats undetermined as requestable', () => {
    expect(mediaPermissionPhase(perm({ granted: false, status: 'undetermined' as PermissionResponse['status'], canAskAgain: true }))).toBe(
      'requestable',
    );
  });
});

describe('normalizeLiveBroadcastPermissions', () => {
  it('marks missing and blocked kinds separately', () => {
    const state = normalizeLiveBroadcastPermissions(
      perm({ granted: false, status: 'denied' as PermissionResponse['status'], canAskAgain: false }),
      perm({ granted: true, status: 'granted' as PermissionResponse['status'] }),
    );
    expect(state.allGranted).toBe(false);
    expect(state.missing).toEqual(['camera']);
    expect(state.blocked).toEqual(['camera']);
    expect(state.requestable).toEqual([]);
  });

  it('allows go live when both granted', () => {
    const state = normalizeLiveBroadcastPermissions(
      perm({ granted: true, status: 'granted' as PermissionResponse['status'] }),
      perm({ granted: true, status: 'granted' as PermissionResponse['status'] }),
    );
    expect(state.allGranted).toBe(true);
    expect(state.missing).toEqual([]);
  });
});

describe('mediaPermissionModalCopy', () => {
  it('uses Apple review preprompt copy for camera', () => {
    const copy = mediaPermissionModalCopy('preprompt', 'camera');
    expect(copy.title).toBe('Camera Access');
    expect(copy.body).toContain('record videos, take photos, or go live');
    expect(copy.primaryLabel).toBe('Continue');
    expect(copy.secondaryLabel).toBe('Not Now');
    expect(copy.showOpenSettings).toBe(false);
  });

  it('offers Open Settings only on denied/blocked follow-up', () => {
    const denied = mediaPermissionModalCopy('denied', 'camera');
    expect(denied.title).toBe('Camera Access Was Not Enabled');
    expect(denied.showOpenSettings).toBe(true);
    expect(denied.secondaryLabel).toBe('Open Settings');

    const blocked = mediaPermissionModalCopy('blocked', 'camera');
    expect(blocked.title).toBe('Camera Access Needed');
    expect(blocked.showOpenSettings).toBe(true);
  });
});

/**
 * Manual iOS QA (App Review Guideline 5.1.1 iv):
 * 1. Fresh install → launch app → no camera prompt on home/feed.
 * 2. Open Creator → Record video → preprompt appears → Continue → native prompt.
 * 3. Tap Don't Allow → stay in PulseVerse, follow-up modal with Not Now + Open Settings.
 * 4. Tap Not Now → dismiss and browse feed/circles normally.
 * 5. Tap Open Settings only when explicitly chosen → iOS Settings opens.
 * 6. Repeat for Go Live step 3 and Take Photo flows.
 */
