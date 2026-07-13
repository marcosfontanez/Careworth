import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, spacing } from '@/theme';
import { pulseImageListThumbProps } from '@/lib/pulseImage';
import { audioPreview, type AudioPreviewState } from '@/lib/audioPreview';
import type { PostSoundAttachment } from '@/lib/postSound/types';
import { soundAttachmentPreviewUri } from '@/lib/postSound/types';
import { formatTrimRangeLabel } from '@/lib/postSound/trim';
import { analytics } from '@/lib/analytics';
import { PostSoundTrimSheet } from '@/components/create/PostSoundTrimSheet';
import { PostSoundCreditSheet } from '@/components/create/PostSoundCreditSheet';
import {
  displaySoundCreditLineForAttachment,
  isUploadSoundCreditComplete,
} from '@/lib/postSound/credit';

interface Props {
  attachment: PostSoundAttachment | null;
  onAdd: () => void;
  onChange: () => void;
  onRemove: () => void;
  onUpdateAttachment: (next: PostSoundAttachment) => void;
  userDisplayName?: string | null;
  disabled?: boolean;
}

function sourceLabel(source: PostSoundAttachment['source'], fromVideo?: boolean): string {
  if (source === 'uploaded_sound') return fromVideo ? 'Audio from video' : 'Your sound';
  return 'PulseVerse Sound';
}

export function PostSoundComposerRow({
  attachment,
  onAdd,
  onChange,
  onRemove,
  onUpdateAttachment,
  userDisplayName,
  disabled,
}: Props) {
  const [audioState, setAudioState] = useState<AudioPreviewState>(audioPreview.getState());
  const [trimOpen, setTrimOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);

  useEffect(() => {
    const unsub = audioPreview.subscribe(setAudioState);
    return () => {
      unsub();
      void audioPreview.stop();
    };
  }, []);

  const previewUrl = soundAttachmentPreviewUri(attachment);
  const previewId = attachment ? `composer-${attachment.source}-${attachment.id}` : '';
  const isPreviewing = Boolean(previewId && audioState.activeId === previewId && audioState.isPlaying);
  const hasTrim =
    attachment?.trimStartSec != null &&
    attachment?.trimEndSec != null &&
    Number.isFinite(attachment.trimStartSec) &&
    Number.isFinite(attachment.trimEndSec);
  const isUploaded = attachment?.source === 'uploaded_sound';
  const creditComplete = isUploaded ? isUploadSoundCreditComplete(attachment) : true;

  const togglePreview = useCallback(async () => {
    if (!attachment || !previewUrl?.trim()) return;
    await audioPreview.toggle(previewId, previewUrl.trim());
  }, [attachment, previewId, previewUrl]);

  if (!attachment) {
    return (
      <TouchableOpacity
        style={styles.addCard}
        onPress={onAdd}
        activeOpacity={0.85}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel="Add sound"
      >
        <View style={styles.addIconWrap}>
          <Ionicons name="musical-notes-outline" size={22} color={colors.primary.teal} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.addTitle}>Add Sound</Text>
          <Text style={styles.addSub}>Optional — PulseVerse sounds or upload your own</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.dark.textMuted} />
      </TouchableOpacity>
    );
  }

  return (
    <>
      <LinearGradient
        colors={['rgba(12,18,32,0.82)', 'rgba(18,26,44,0.92)']}
        style={styles.selectedCard}
      >
        <View style={styles.selectedTop}>
          <Text style={styles.kicker}>Sound added</Text>
          <TouchableOpacity onPress={onRemove} hitSlop={8} disabled={disabled}>
            <Text style={styles.removeText}>Remove sound</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.row}>
          {attachment.artworkUrl ? (
            <Image
              source={{ uri: attachment.artworkUrl }}
              style={styles.art}
              contentFit="cover"
              {...pulseImageListThumbProps}
            />
          ) : (
            <View style={[styles.art, styles.artPh]}>
              <Ionicons
                name={attachment.fromVideo ? 'videocam' : 'musical-notes'}
                size={22}
                color={colors.primary.gold}
              />
            </View>
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} numberOfLines={1}>{attachment.title}</Text>
            <Text style={styles.meta} numberOfLines={1}>
              {isUploaded
                ? displaySoundCreditLineForAttachment(attachment)
                : attachment.artist?.trim() || sourceLabel(attachment.source, attachment.fromVideo)}
            </Text>
            <Text style={styles.sourceTag}>
              {sourceLabel(attachment.source, attachment.fromVideo)}
            </Text>
            {isUploaded && !creditComplete ? (
              <Text style={styles.creditWarn}>Credit required before posting</Text>
            ) : null}
            {hasTrim ? (
              <Text style={styles.trimTag}>
                {formatTrimRangeLabel(attachment.trimStartSec!, attachment.trimEndSec!)}
              </Text>
            ) : null}
          </View>
          {previewUrl ? (
            <TouchableOpacity
              style={styles.previewBtn}
              onPress={() => void togglePreview()}
              disabled={disabled}
              accessibilityLabel={isPreviewing ? 'Pause sound preview' : 'Preview sound'}
            >
              <Ionicons
                name={isPreviewing ? 'pause' : 'play'}
                size={18}
                color={colors.primary.teal}
              />
            </TouchableOpacity>
          ) : null}
        </View>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.changeBtn}
            onPress={() => {
              analytics.track('creator_add_sound_opened', { surface: 'photo_composer_change' });
              onChange();
            }}
            disabled={disabled}
            activeOpacity={0.85}
          >
            <Text style={styles.changeBtnText}>Change sound</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.changeBtn}
            onPress={() => setTrimOpen(true)}
            disabled={disabled || !previewUrl}
            activeOpacity={0.85}
          >
            <Text style={styles.changeBtnText}>Crop sound</Text>
          </TouchableOpacity>
          {isUploaded ? (
            <TouchableOpacity
              style={styles.changeBtn}
              onPress={() => setCreditOpen(true)}
              disabled={disabled}
              activeOpacity={0.85}
            >
              <Text style={styles.changeBtnText}>Edit credit</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {attachment.source === 'uploaded_sound' && attachment.fromVideo ? (
          <Text style={styles.helper}>Video is not shown on your post — only the audio plays.</Text>
        ) : null}
      </LinearGradient>

      <PostSoundTrimSheet
        visible={trimOpen}
        attachment={attachment}
        onClose={() => setTrimOpen(false)}
        onSave={onUpdateAttachment}
      />
      {isUploaded ? (
        <PostSoundCreditSheet
          visible={creditOpen}
          attachment={attachment}
          userDisplayName={userDisplayName}
          onClose={() => setCreditOpen(false)}
          onSave={onUpdateAttachment}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dark.cardAlt,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  addIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(20,184,166,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTitle: { fontSize: 15, fontWeight: '800', color: colors.dark.text },
  addSub: { fontSize: 12, color: colors.dark.textMuted, marginTop: 2 },
  selectedCard: {
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.25)',
  },
  selectedTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  kicker: { fontSize: 11, fontWeight: '800', color: colors.primary.teal, letterSpacing: 0.6 },
  removeText: { fontSize: 12, fontWeight: '700', color: '#F87171' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  art: { width: 52, height: 52, borderRadius: 12 },
  artPh: {
    backgroundColor: colors.dark.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '800', color: colors.dark.text },
  meta: { fontSize: 12, color: colors.dark.textSecondary, marginTop: 2 },
  sourceTag: { fontSize: 10, fontWeight: '700', color: colors.dark.textMuted, marginTop: 4 },
  trimTag: { fontSize: 10, fontWeight: '700', color: colors.primary.teal, marginTop: 4 },
  creditWarn: { fontSize: 10, fontWeight: '700', color: '#F87171', marginTop: 4 },
  previewBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(20,184,166,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  changeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  changeBtnText: { fontSize: 12, fontWeight: '700', color: colors.dark.textSecondary },
  helper: { fontSize: 11, color: colors.dark.textMuted, marginTop: 8 },
});
