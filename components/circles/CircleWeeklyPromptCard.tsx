import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, colors } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { CircleThemedPanel } from '@/components/circles/CircleThemedPanel';
import { useCirclePanelTheme } from '@/lib/circles/circlePanelLayout';
import type { CircleAccent } from '@/lib/circleAccents';
import type { CircleWeeklyPrompt } from '@/lib/circleWeeklyPrompts';

type Props = {
  prompt: CircleWeeklyPrompt;
  accent: CircleAccent;
  onPress: () => void;
  onDismiss?: () => void;
};

export function CircleWeeklyPromptCard({ prompt, accent, onPress, onDismiss }: Props) {
  const panel = useCirclePanelTheme();
  const { currentTheme: theme } = useAppTheme();
  return (
    <CircleThemedPanel borderColor={`${accent.color}44`}>
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: `${accent.color}22` }]}>
          <Ionicons name="sparkles-outline" size={14} color={accent.color} />
          <Text style={[styles.badgeText, { color: accent.color }]}>This week</Text>
        </View>
        {onDismiss ? (
          <TouchableOpacity onPress={onDismiss} hitSlop={8} accessibilityLabel="Dismiss prompt">
            <Ionicons name="close" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={[panel.title, { color: theme.text }]} numberOfLines={2}>
        {prompt.title}
      </Text>
      <Text style={panel.body} numberOfLines={3}>
        {prompt.body}
      </Text>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        style={[styles.cta, { backgroundColor: accent.color }]}
      >
        <Text style={styles.ctaText} numberOfLines={2} ellipsizeMode="tail">
          {prompt.cta}
        </Text>
        <View style={styles.ctaArrow}>
          <Ionicons name="arrow-forward" size={16} color="#FFF" />
        </View>
      </TouchableOpacity>
    </CircleThemedPanel>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '800', color: colors.dark.text, marginBottom: 6, lineHeight: 21 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: borderRadius.button,
    marginTop: 12,
    minHeight: 44,
  },
  ctaText: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 18,
  },
  ctaArrow: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    flexShrink: 0,
  },
});
