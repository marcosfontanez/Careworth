import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { SharkWeekAnimatedBorder } from '@/components/borders/SharkWeekAnimatedBorder';
import { StackScreenHeader } from '@/components/ui/StackScreenHeader';
import type { SharkWeekIntensity } from '@/lib/borders/sharkWeekAssets';
import { colors, spacing } from '@/theme';

const SAMPLE_AVATAR = 'https://api.dicebear.com/7.x/avataaars/png?seed=SharkWeek&size=320';

const SIZE_PRESETS = [
  { label: 'Feed (72)', size: 72 },
  { label: 'Profile (168)', size: 168 },
  { label: 'Hero (320)', size: 320 },
] as const;

const INTENSITY_OPTIONS: SharkWeekIntensity[] = ['low', 'medium', 'high'];

/**
 * Dev / design preview for the Shark Week animated border.
 * Drop into a screen or navigate via a dev route.
 */
export function SharkWeekAnimatedBorderPreview() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState(320);
  const [intensity, setIntensity] = useState<SharkWeekIntensity>('medium');
  const [autoPlay, setAutoPlay] = useState(true);
  const [loop, setLoop] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + spacing.lg }]}>
      <StackScreenHeader
        insetTop={insets.top}
        title="Shark Week Border"
        onPressLeft={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={['#061018', '#0c1828', '#061018']} style={styles.stage}>
          <SharkWeekAnimatedBorder
            key={replayKey}
            size={size}
            avatarUri={SAMPLE_AVATAR}
            autoPlay={autoPlay}
            loop={loop}
            intensity={intensity}
            reducedMotion={reducedMotion}
          />
        </LinearGradient>

        <Text style={styles.sectionLabel}>Size</Text>
        <View style={styles.row}>
          {SIZE_PRESETS.map((preset) => {
            const on = size === preset.size;
            return (
              <TouchableOpacity
                key={preset.label}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => setSize(preset.size)}
                activeOpacity={0.88}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{preset.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Intensity</Text>
        <View style={styles.row}>
          {INTENSITY_OPTIONS.map((opt) => {
            const on = intensity === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => setIntensity(opt)}
                activeOpacity={0.88}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Auto play</Text>
          <Switch value={autoPlay} onValueChange={setAutoPlay} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Loop</Text>
          <Switch value={loop} onValueChange={setLoop} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Reduced motion</Text>
          <Switch value={reducedMotion} onValueChange={setReducedMotion} />
        </View>

        <TouchableOpacity
          style={styles.replayBtn}
          onPress={() => setReplayKey((k) => k + 1)}
          activeOpacity={0.88}
        >
          <Text style={styles.replayText}>Replay animation</Text>
        </TouchableOpacity>

        <Text style={styles.note}>
          Tune layer positions in `lib/borders/sharkWeekAssets.ts` → `sharkWeekLayouts()` if PNG
          alignment needs adjustment after export.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#060b14',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.18)',
  },
  sectionLabel: {
    color: colors.dark.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
    backgroundColor: 'rgba(12, 18, 32, 0.72)',
  },
  chipOn: {
    borderColor: colors.primary.teal,
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
  },
  chipText: {
    color: colors.dark.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  chipTextOn: {
    color: colors.primary.teal,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleLabel: {
    color: colors.dark.text,
    fontSize: 15,
  },
  replayBtn: {
    marginTop: spacing.sm,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(34, 211, 238, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.35)',
  },
  replayText: {
    color: colors.primary.teal,
    fontWeight: '700',
    fontSize: 14,
  },
  note: {
    color: colors.dark.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: spacing.sm,
  },
});

export default SharkWeekAnimatedBorderPreview;
