import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, borderRadius, spacing } from '@/theme';
import { WaveformTimeline } from '@/components/create/WaveformTimeline';
import type { PostSoundAttachment } from '@/lib/postSound/types';
import { soundAttachmentPreviewUri } from '@/lib/postSound/types';
import { probeSoundDurationSec } from '@/lib/postSound/probeSoundDuration';
import {
  formatTrimRangeLabel,
  normalizePostSoundTrim,
  POST_SOUND_TRIM_MIN_SEC,
} from '@/lib/postSound/trim';
import { soundTrimPreview } from '@/lib/postSound/soundTrimPreview';

interface Props {
  visible: boolean;
  attachment: PostSoundAttachment | null;
  onClose: () => void;
  onSave: (next: PostSoundAttachment) => void;
}

export function PostSoundTrimSheet({ visible, attachment, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const previewUri = soundAttachmentPreviewUri(attachment);
  const [loadingDuration, setLoadingDuration] = useState(false);
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(POST_SOUND_TRIM_MIN_SEC);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    if (!visible || !attachment || !previewUri) return;

    let cancelled = false;
    setLoadingDuration(true);
    setPreviewing(false);
    void soundTrimPreview.stop();

    const seedDuration = attachment.durationSec;
    (async () => {
      let total = seedDuration != null && seedDuration > 0 ? seedDuration : null;
      if (!total) {
        total = await probeSoundDurationSec(previewUri);
      }
      if (cancelled) return;
      if (!total || total < POST_SOUND_TRIM_MIN_SEC) {
        setDurationSec(null);
        setLoadingDuration(false);
        return;
      }

      const normalized = normalizePostSoundTrim(
        total,
        attachment.trimStartSec,
        attachment.trimEndSec,
      );
      setDurationSec(normalized.durationSec);
      setTrimStart(normalized.trimStartSec);
      setTrimEnd(normalized.trimEndSec);
      setLoadingDuration(false);
    })();

    return () => {
      cancelled = true;
      void soundTrimPreview.stop();
      setPreviewing(false);
    };
  }, [visible, attachment, previewUri]);

  useEffect(() => {
    if (visible) return;
    void soundTrimPreview.stop();
    setPreviewing(false);
  }, [visible]);

  useEffect(() => {
    soundTrimPreview.updateTrimWindow(trimStart, trimEnd);
  }, [trimStart, trimEnd]);

  const trimLabel = useMemo(
    () => formatTrimRangeLabel(trimStart, trimEnd),
    [trimStart, trimEnd],
  );

  const minEnd = trimStart + POST_SOUND_TRIM_MIN_SEC;
  const maxEnd = durationSec ?? trimEnd;

  const togglePreview = useCallback(async () => {
    if (!previewUri || durationSec == null) return;
    if (previewing) {
      await soundTrimPreview.stop();
      setPreviewing(false);
      return;
    }
    await soundTrimPreview.play(previewUri, trimStart, trimEnd);
    setPreviewing(true);
  }, [previewUri, durationSec, previewing, trimStart, trimEnd]);

  const handleSave = useCallback(() => {
    if (!attachment || durationSec == null) return;
    void soundTrimPreview.stop();
    setPreviewing(false);
    onSave({
      ...attachment,
      durationSec,
      trimStartSec: trimStart,
      trimEndSec: trimEnd,
    });
    onClose();
  }, [attachment, durationSec, trimStart, trimEnd, onSave, onClose]);

  if (!attachment) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text style={styles.title}>Crop sound</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.dark.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle} numberOfLines={1}>
            {attachment.title}
          </Text>
          <Text style={styles.hint}>
            Choose the part that plays on your photo. Up to 60 seconds.
          </Text>

          {loadingDuration ? (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary.teal} />
            </View>
          ) : durationSec == null ? (
            <View style={styles.center}>
              <Text style={styles.emptyText}>Could not read sound length. Try another file.</Text>
            </View>
          ) : (
            <>
              <WaveformTimeline
                uri={previewUri ?? attachment.id}
                durationSec={durationSec}
                trimStart={trimStart}
                trimEnd={trimEnd}
              />

              <Text style={styles.trimMeta}>{trimLabel}</Text>

              <Text style={styles.sliderLabel}>Start</Text>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={Math.max(0, trimEnd - POST_SOUND_TRIM_MIN_SEC)}
                value={trimStart}
                onValueChange={(v) => {
                  const nextStart = Math.min(v, trimEnd - POST_SOUND_TRIM_MIN_SEC);
                  setTrimStart(Math.max(0, nextStart));
                }}
                minimumTrackTintColor={colors.primary.teal}
                maximumTrackTintColor={colors.dark.border}
                thumbTintColor={colors.primary.teal}
              />

              <Text style={styles.sliderLabel}>End</Text>
              <Slider
                style={styles.slider}
                minimumValue={minEnd}
                maximumValue={maxEnd}
                value={Math.max(minEnd, trimEnd)}
                onValueChange={(v) => setTrimEnd(Math.min(v, maxEnd))}
                minimumTrackTintColor={colors.primary.teal}
                maximumTrackTintColor={colors.dark.border}
                thumbTintColor={colors.primary.gold}
              />

              <View style={styles.actions}>
                <TouchableOpacity style={styles.previewBtn} onPress={() => void togglePreview()} activeOpacity={0.85}>
                  <Ionicons name={previewing ? 'pause' : 'play'} size={18} color={colors.primary.teal} />
                  <Text style={styles.previewBtnText}>{previewing ? 'Pause preview' : 'Preview clip'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
                  <Text style={styles.saveBtnText}>Use this clip</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.dark.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.dark.border,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.dark.text },
  subtitle: { fontSize: 14, fontWeight: '700', color: colors.dark.textSecondary, marginBottom: 4 },
  hint: { fontSize: 12, color: colors.dark.textMuted, marginBottom: 14, lineHeight: 18 },
  center: { paddingVertical: 32, alignItems: 'center' },
  emptyText: { color: colors.dark.textMuted, textAlign: 'center', paddingHorizontal: 20 },
  trimMeta: {
    marginTop: 10,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary.teal,
    textAlign: 'center',
  },
  sliderLabel: { fontSize: 11, fontWeight: '700', color: colors.dark.textMuted, marginTop: 4 },
  slider: { width: '100%', height: 36 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  previewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  previewBtnText: { fontSize: 13, fontWeight: '700', color: colors.dark.textSecondary },
  saveBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary.teal,
  },
  saveBtnText: { fontSize: 13, fontWeight: '800', color: colors.dark.text },
});
