import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useCirclePanelTheme } from '@/lib/circles/circlePanelLayout';
import { circleCardsUsePremiumShell } from '@/lib/circles/circleThemedCard';
import { rhythm } from '@/theme';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Optional accent tint on the panel rim. */
  borderColor?: string;
};

/** Circle room identity panels — horror gradient + FX when a premium pack theme is active. */
export function CircleThemedPanel({ children, style, borderColor }: Props) {
  const { currentTheme: theme } = useAppTheme();
  const panel = useCirclePanelTheme();
  const premiumShell = circleCardsUsePremiumShell(theme);

  const card = (
    <View
      style={[
        panel.panel,
        premiumShell ? styles.panelInShell : null,
        borderColor ? { borderColor } : null,
        style,
      ]}
    >
      {children}
    </View>
  );

  if (!premiumShell) return card;

  return (
    <AppThemedCardShell theme={theme} borderRadius={rhythm.cardRadius} style={styles.shell}>
      {card}
    </AppThemedCardShell>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginHorizontal: rhythm.circleRoomHorizontalInset,
    marginBottom: rhythm.circlePanelMarginBottom,
  },
  panelInShell: {
    marginHorizontal: 0,
    marginBottom: 0,
  },
});
