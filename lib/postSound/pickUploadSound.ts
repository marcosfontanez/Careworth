import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

export type PickedUploadSound = {
  localUri: string;
  mimeType: string;
  fileName: string;
  title: string;
  fromVideo: boolean;
  durationMs?: number;
};

function titleFromFileName(name: string): string {
  const base = name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').trim();
  return base.slice(0, 80) || 'Original sound';
}

function newUploadId(): string {
  return `upload-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Pick an audio file (m4a, mp3, wav, etc.) from the device. */
export async function pickUploadAudioFile(): Promise<PickedUploadSound | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['audio/*', 'public.audio', 'public.mpeg-4-audio'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const uri = asset.uri?.trim();
  if (!uri) return null;
  const fileName = asset.name?.trim() || 'sound.m4a';
  return {
    localUri: uri,
    mimeType: asset.mimeType?.trim() || 'audio/m4a',
    fileName,
    title: titleFromFileName(fileName),
    fromVideo: false,
  };
}

/** Pick a video — only its audio track is used on the photo post (video is not shown). */
export async function pickUploadVideoForSound(): Promise<PickedUploadSound | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (perm.status !== 'granted') {
    throw new Error('Photo library access is needed to choose a video.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['videos'],
    allowsEditing: false,
    quality: 1,
    videoMaxDuration: 300,
  });

  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  const uri = asset.uri?.trim();
  if (!uri) return null;

  const ext = uri.split('.').pop()?.toLowerCase().split('?')[0] ?? 'mp4';
  const fileName = asset.fileName?.trim() || `sound-from-video.${ext}`;
  const mimeType = asset.mimeType?.trim() || (ext === 'mov' ? 'video/quicktime' : 'video/mp4');

  return {
    localUri: uri,
    mimeType,
    fileName,
    title: titleFromFileName(fileName),
    fromVideo: true,
    durationMs: asset.duration != null ? Math.round(asset.duration * 1000) : undefined,
  };
}

export function pickedUploadToAttachment(picked: PickedUploadSound): import('./types').PostSoundAttachment {
  return {
    source: 'uploaded_sound',
    id: newUploadId(),
    title: picked.title,
    localUri: picked.localUri,
    mimeType: picked.mimeType,
    fileName: picked.fileName,
    fromVideo: picked.fromVideo,
    durationMs: picked.durationMs,
    durationSec:
      picked.durationMs != null && Number.isFinite(picked.durationMs)
        ? picked.durationMs / 1000
        : undefined,
  };
}
