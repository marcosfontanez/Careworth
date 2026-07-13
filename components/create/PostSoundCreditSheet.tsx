import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, borderRadius, spacing } from '@/theme';
import { AccentComposerFrame, AccentCharCount } from '@/components/ui/AccentComposerFrame';
import type { PostSoundAttachment } from '@/lib/postSound/types';
import {
  applyUploadSoundCredit,
  isUploadSoundCreditComplete,
  POST_SOUND_CREDIT_CREATOR_MAX,
  POST_SOUND_CREDIT_TITLE_MAX,
  type PostSoundCreditType,
} from '@/lib/postSound/credit';
import { analytics } from '@/lib/analytics';

const WINDOW_HEIGHT = Dimensions.get('window').height;
const SHEET_MAX_HEIGHT = Math.round(WINDOW_HEIGHT * 0.88);

interface Props {
  visible: boolean;
  attachment: PostSoundAttachment | null;
  userDisplayName?: string | null;
  onClose: () => void;
  onSave: (next: PostSoundAttachment) => void;
}

export function PostSoundCreditSheet({
  visible,
  attachment,
  userDisplayName,
  onClose,
  onSave,
}: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [creditCreatorName, setCreditCreatorName] = useState('');
  const [creditType, setCreditType] = useState<PostSoundCreditType>('self');
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [attemptedSave, setAttemptedSave] = useState(false);

  useEffect(() => {
    if (!visible || !attachment) return;
    setTitle(attachment.title?.trim() ?? '');
    setCreditCreatorName(
      attachment.creditCreatorName?.trim() ||
        attachment.artist?.trim() ||
        (attachment.creditType === 'self' ? userDisplayName?.trim() ?? '' : ''),
    );
    setCreditType(attachment.creditType ?? 'self');
    setRightsConfirmed(Boolean(attachment.rightsConfirmed));
    setAttemptedSave(false);
  }, [visible, attachment, userDisplayName]);

  const draftAttachment = useMemo(() => {
    if (!attachment) return null;
    return applyUploadSoundCredit(attachment, {
      title,
      creditCreatorName,
      creditType,
      rightsConfirmed,
    });
  }, [attachment, title, creditCreatorName, creditType, rightsConfirmed]);

  const canSave = draftAttachment ? isUploadSoundCreditComplete(draftAttachment) : false;

  const creatorError =
    attemptedSave && creditCreatorName.trim().length < 2
      ? 'Enter the creator name to credit.'
      : null;

  const handleSelectCreditType = useCallback(
    (next: PostSoundCreditType) => {
      setCreditType(next);
      if (next === 'self' && !creditCreatorName.trim() && userDisplayName?.trim()) {
        setCreditCreatorName(userDisplayName.trim());
      }
    },
    [creditCreatorName, userDisplayName],
  );

  const handleSave = useCallback(() => {
    if (!draftAttachment) return;
    setAttemptedSave(true);
    if (!isUploadSoundCreditComplete(draftAttachment)) return;

    analytics.track('creator_upload_sound_credit_saved', {
      credit_type: draftAttachment.creditType,
      from_video: Boolean(draftAttachment.fromVideo),
    });
    onSave(draftAttachment);
    onClose();
  }, [draftAttachment, onSave, onClose]);

  if (!visible || !attachment) return null;

  const fromVideo = Boolean(attachment.fromVideo);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Dismiss sound credit form">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardWrap}
          pointerEvents="box-none"
        >
          <Pressable
            style={[styles.sheet, { maxHeight: SHEET_MAX_HEIGHT, paddingBottom: insets.bottom + 12 }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.handle} />
            <View style={styles.headerRow}>
              <Text style={styles.title}>Credit this sound</Text>
              <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityLabel="Close">
                <Ionicons name="close" size={24} color={colors.dark.text} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.scrollBody}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator
              nestedScrollEnabled
            >
              <View style={styles.notice}>
                <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary.teal} />
                <Text style={styles.noticeText}>
                  Uploaded audio must include accurate creator credit. This helps protect creators and
                  keeps PulseVerse compliant with copyright rules.
                </Text>
              </View>

              {fromVideo ? (
                <Text style={styles.helper}>
                  Only the audio from your video will play on the post — the video itself is not shown.
                </Text>
              ) : null}

              <AccentComposerFrame
                accentColor={colors.primary.teal}
                hint="Sound title"
                compact
                noShadow
                footer={
                  <AccentCharCount
                    length={title.length}
                    max={POST_SOUND_CREDIT_TITLE_MAX}
                    accentColor={colors.primary.teal}
                    warnWithin={10}
                  />
                }
              >
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={(t) => setTitle(t.slice(0, POST_SOUND_CREDIT_TITLE_MAX))}
                  placeholder="e.g. Night shift focus mix"
                  placeholderTextColor={colors.dark.textMuted}
                  maxLength={POST_SOUND_CREDIT_TITLE_MAX}
                />
              </AccentComposerFrame>

              <View style={styles.typeRow}>
                <TouchableOpacity
                  style={[styles.typeChip, creditType === 'self' && styles.typeChipOn]}
                  onPress={() => handleSelectCreditType('self')}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.typeChipText, creditType === 'self' && styles.typeChipTextOn]}>
                    I created this
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeChip, creditType === 'other' && styles.typeChipOn]}
                  onPress={() => handleSelectCreditType('other')}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.typeChipText, creditType === 'other' && styles.typeChipTextOn]}>
                    Credit another creator
                  </Text>
                </TouchableOpacity>
              </View>

              <AccentComposerFrame
                accentColor={colors.primary.gold}
                hint={creditType === 'self' ? 'Your creator name' : 'Creator to credit'}
                compact
                noShadow
                footer={
                  <AccentCharCount
                    length={creditCreatorName.length}
                    max={POST_SOUND_CREDIT_CREATOR_MAX}
                    accentColor={colors.primary.gold}
                    warnWithin={10}
                  />
                }
              >
                <TextInput
                  style={styles.input}
                  value={creditCreatorName}
                  onChangeText={(t) => setCreditCreatorName(t.slice(0, POST_SOUND_CREDIT_CREATOR_MAX))}
                  placeholder={
                    creditType === 'self'
                      ? userDisplayName?.trim() || 'Your name or handle'
                      : 'Artist, band, or creator name'
                  }
                  placeholderTextColor={colors.dark.textMuted}
                  maxLength={POST_SOUND_CREDIT_CREATOR_MAX}
                  autoCapitalize="words"
                />
              </AccentComposerFrame>
              {creatorError ? <Text style={styles.errorText}>{creatorError}</Text> : null}

              <TouchableOpacity
                style={[styles.confirmRow, rightsConfirmed && styles.confirmRowOn]}
                onPress={() => setRightsConfirmed((v) => !v)}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={rightsConfirmed ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={rightsConfirmed ? '#22C55E' : colors.dark.textSecondary}
                />
                <Text style={[styles.confirmText, rightsConfirmed && styles.confirmTextOn]}>
                  I confirm I have permission to use this audio and the credit above is accurate.
                </Text>
              </TouchableOpacity>
              {attemptedSave && !rightsConfirmed ? (
                <Text style={styles.errorText}>Please confirm rights and credit before continuing.</Text>
              ) : null}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.85}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, !canSave && styles.saveBtnDisabled]}
                  onPress={handleSave}
                  activeOpacity={0.85}
                >
                  <Text style={styles.saveBtnText}>Save credit</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  keyboardWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.dark.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    paddingTop: 8,
    borderWidth: 1,
    borderColor: colors.dark.border,
    overflow: 'hidden',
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
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '800', color: colors.dark.text },
  scrollBody: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: spacing.lg,
    gap: 4,
  },
  notice: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(20,184,166,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.25)',
    marginBottom: 12,
  },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 18, color: colors.dark.textSecondary },
  helper: {
    fontSize: 12,
    color: colors.dark.textMuted,
    marginBottom: 12,
    lineHeight: 18,
  },
  input: { fontSize: 15, color: colors.dark.text, paddingVertical: 8 },
  typeRow: { flexDirection: 'row', gap: 8, marginVertical: 12 },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.dark.cardAlt,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  typeChipOn: {
    backgroundColor: 'rgba(20,184,166,0.15)',
    borderColor: 'rgba(45,212,191,0.35)',
  },
  typeChipText: { fontSize: 12, fontWeight: '700', color: colors.dark.textMuted },
  typeChipTextOn: { color: colors.primary.teal },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
    padding: 12,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.dark.border,
    backgroundColor: colors.dark.cardAlt,
  },
  confirmRowOn: {
    borderColor: 'rgba(34,197,94,0.45)',
    backgroundColor: 'rgba(34,197,94,0.08)',
  },
  confirmText: { flex: 1, fontSize: 12, lineHeight: 18, color: colors.dark.textSecondary },
  confirmTextOn: { color: '#BBF7D0' },
  errorText: {
    marginTop: 6,
    fontSize: 12,
    color: '#F87171',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 8 },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.dark.border,
  },
  cancelBtnText: { fontSize: 13, fontWeight: '700', color: colors.dark.textSecondary },
  saveBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary.teal,
  },
  saveBtnDisabled: { opacity: 0.45 },
  saveBtnText: { fontSize: 13, fontWeight: '800', color: colors.dark.text },
});
