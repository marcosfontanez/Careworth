import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { colors, typography, spacing, iconSize, touchTarget } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { isLightAppThemeKey } from '@/theme/appThemes';

type IonName = ComponentProps<typeof Ionicons>['name'];

type Props = {
  insetTop: number;
  title: string;
  onPressLeft: () => void;
  /** Default: back arrow */
  leftIcon?: IonName;
  leftAccessibilityLabel?: string;
  /** Small widget beside title (e.g. unread count) */
  titleAccessory?: React.ReactNode;
  /** Trailing control — use placeholder width when omitting for balance */
  right?: React.ReactNode;
  /** When true, colors follow the active app theme on light palettes. */
  themed?: boolean;
};

export function StackScreenHeader({
  insetTop,
  title,
  onPressLeft,
  leftIcon = 'arrow-back',
  leftAccessibilityLabel = 'Go back',
  titleAccessory,
  right,
  themed = false,
}: Props) {
  const { currentTheme: theme } = useAppTheme();
  const lightThemed = themed && isLightAppThemeKey(theme.key);
  const iconColor = lightThemed ? theme.text : colors.dark.text;
  const titleColor = lightThemed ? theme.text : colors.dark.text;
  const barBg = lightThemed ? theme.background : undefined;
  const slot = touchTarget.min;
  return (
    <View style={[styles.bar, barBg ? { backgroundColor: barBg } : null, { paddingTop: insetTop + spacing.sm }]}>
      <TouchableOpacity
        onPress={onPressLeft}
        style={styles.hit}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={leftAccessibilityLabel}
      >
        <Ionicons name={leftIcon} size={iconSize.lg} color={iconColor} />
      </TouchableOpacity>

      <View style={styles.center}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: titleColor }]} numberOfLines={1}>
            {title}
          </Text>
          {titleAccessory}
        </View>
      </View>

      <View style={[styles.rightSlot, styles.hitRight]}>
        {right ?? <View style={{ width: slot }} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  hit: {
    width: touchTarget.min,
    height: touchTarget.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hitRight: {
    alignItems: 'flex-end',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: '100%',
  },
  title: {
    ...typography.screenTitle,
    color: colors.dark.text,
    textAlign: 'center',
  },
  rightSlot: {
    width: touchTarget.min,
    minHeight: touchTarget.min,
    justifyContent: 'center',
  },
});
