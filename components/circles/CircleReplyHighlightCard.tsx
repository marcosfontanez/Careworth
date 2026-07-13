import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { useAppTheme } from '@/hooks/useAppTheme';
import { circleCardsUsePremiumShell, getCircleCardFillStyle } from '@/lib/circles/circleThemedCard';
import { rhythm } from '@/theme';

type Props = {
  accent: string;
  onPress: () => void;
  title: string;
  preview?: string;
  meta: string;
  titleLines?: number;
  style?: StyleProp<ViewStyle>;
};

/** Circles tab reply / question highlight row — respects premium pack card shell. */
export function CircleReplyHighlightCard({
  accent,
  onPress,
  title,
  preview,
  meta,
  titleLines = 1,
  style,
}: Props) {
  const { currentTheme: theme } = useAppTheme();
  const fill = getCircleCardFillStyle(theme);
  const premiumShell = circleCardsUsePremiumShell(theme);
  const text = {
    title: { color: theme.text } as TextStyle,
    preview: { color: theme.textMuted } as TextStyle,
    meta: { color: theme.textMuted } as TextStyle,
  };

  const card = (
    <TouchableOpacity
      style={[styles.card, fill, { borderLeftColor: accent }, style]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Text style={[styles.title, text.title]} numberOfLines={titleLines}>
        {title}
      </Text>
      {preview ? (
        <Text style={[styles.preview, text.preview]} numberOfLines={2}>
          {preview}
        </Text>
      ) : null}
      <Text style={[styles.meta, text.meta]}>{meta}</Text>
    </TouchableOpacity>
  );

  if (!premiumShell) return card;

  return (
    <AppThemedCardShell theme={theme} borderRadius={rhythm.cardRadius}>
      {card}
    </AppThemedCardShell>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: rhythm.cardPaddingMedium,
    borderRadius: rhythm.cardRadius,
    borderLeftWidth: 3,
    gap: 4,
    minHeight: rhythm.circleConversationMinHeight,
  },
  title: { fontSize: 15, fontWeight: '700', lineHeight: 20, minHeight: 40 },
  preview: { fontSize: 13, lineHeight: 18, minHeight: 18 },
  meta: { fontSize: 12, marginTop: 4, minHeight: 16 },
});
