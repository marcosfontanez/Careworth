import {
  mediaPermissionModalCopy,
  type MediaPermissionModalAction,
  type MediaPermissionModalKind,
  type MediaPermissionModalVariant,
} from '@/lib/permissions/mediaPermissionTypes';
import { create } from 'zustand';

type PendingModal = {
  variant: MediaPermissionModalVariant;
  kind: MediaPermissionModalKind;
  resolve: (action: MediaPermissionModalAction) => void;
};

type MediaPermissionModalState = {
  visible: boolean;
  variant: MediaPermissionModalVariant;
  kind: MediaPermissionModalKind;
  pending: PendingModal | null;
  show: (
    variant: MediaPermissionModalVariant,
    kind: MediaPermissionModalKind,
  ) => Promise<MediaPermissionModalAction>;
  respond: (action: MediaPermissionModalAction) => void;
};

export const useMediaPermissionModal = create<MediaPermissionModalState>((set, get) => ({
  visible: false,
  variant: 'preprompt',
  kind: 'camera',
  pending: null,
  show: (variant, kind) =>
    new Promise<MediaPermissionModalAction>((resolve) => {
      set({
        visible: true,
        variant,
        kind,
        pending: { variant, kind, resolve },
      });
    }),
  respond: (action) => {
    const pending = get().pending;
    pending?.resolve(action);
    set({ visible: false, pending: null });
  },
}));

export function getActiveMediaPermissionModalCopy() {
  const { variant, kind } = useMediaPermissionModal.getState();
  return mediaPermissionModalCopy(variant, kind);
}
