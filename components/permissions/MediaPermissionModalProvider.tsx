import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { borderRadius, colors, pulseverse, shadows, spacing, typography } from '@/theme';
import {
  getActiveMediaPermissionModalCopy,
  useMediaPermissionModal,
} from '@/lib/permissions/mediaPermissionModalStore';

export function MediaPermissionModalProvider() {
  const visible = useMediaPermissionModal((s) => s.visible);
  const variant = useMediaPermissionModal((s) => s.variant);
  const kind = useMediaPermissionModal((s) => s.kind);
  const respond = useMediaPermissionModal((s) => s.respond);

  if (!visible) return null;

  const copy = getActiveMediaPermissionModalCopy();
  const isPreprompt = variant === 'preprompt';
  const iconName =
    kind === 'microphone'
      ? 'mic-outline'
      : kind === 'camera_and_microphone'
        ? 'videocam-outline'
        : 'camera-outline';

  const onPrimary = () => {
    respond(isPreprompt ? 'continue' : 'not_now');
  };

  const onSecondary = () => {
    if (isPreprompt) {
      respond('not_now');
      return;
    }
    respond('open_settings');
  };

  return (
    <Modal visible animationType="fade" transparent onRequestClose={() => respond('not_now')}>
      <Pressable style={styles.backdrop} onPress={() => respond('not_now')}>
        <Pressable style={styles.cardWrap} onPress={(e) => e.stopPropagation()}>
          <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFillObject} />
          <LinearGradient
            colors={['rgba(12,18,32,0.94)', 'rgba(18,26,44,0.98)']}
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={['rgba(34,211,238,0.35)', 'rgba(56,189,248,0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.accentStripe}
          />

          <View style={styles.iconOrb}>
            <Ionicons name={iconName} size={24} color={pulseverse.electricSoft} />
          </View>

          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.body}>{copy.body}</Text>

          <View style={styles.actions}>
            {isPreprompt ? (
              <>
                <TouchableOpacity style={styles.primaryBtn} onPress={onPrimary} activeOpacity={0.88}>
                  <Text style={styles.primaryBtnTxt}>{copy.primaryLabel}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryBtn} onPress={onSecondary} activeOpacity={0.88}>
                  <Text style={styles.secondaryBtnTxt}>{copy.secondaryLabel}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity style={styles.primaryBtn} onPress={onPrimary} activeOpacity={0.88}>
                  <Text style={styles.primaryBtnTxt}>{copy.primaryLabel}</Text>
                </TouchableOpacity>
                {copy.showOpenSettings ? (
                  <TouchableOpacity style={styles.secondaryBtn} onPress={onSecondary} activeOpacity={0.88}>
                    <Ionicons name="settings-outline" size={16} color={pulseverse.electricSoft} />
                    <Text style={styles.secondaryBtnTxt}>{copy.secondaryLabel}</Text>
                  </TouchableOpacity>
                ) : null}
              </>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,8,14,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 380,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.22)',
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    ...shadows.card,
  },
  accentStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  iconOrb: {
    alignSelf: 'center',
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,28,48,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.25)',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    fontSize: 20,
    color: colors.dark.text,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  body: {
    ...typography.body,
    color: colors.dark.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  actions: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: pulseverse.electric,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    ...shadows.ctaSoft,
  },
  primaryBtnTxt: {
    ...typography.button,
    fontWeight: '800',
    color: pulseverse.onElectric,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.35)',
    backgroundColor: 'rgba(15,28,48,0.55)',
  },
  secondaryBtnTxt: {
    ...typography.button,
    fontWeight: '700',
    color: pulseverse.electricSoft,
  },
});
