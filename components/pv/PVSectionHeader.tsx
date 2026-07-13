import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { spacing, pvKit, getSectionTextStyles } from '@/theme';
import { useMyPulseSurfaceTheme } from '@/contexts/ProfileRenderThemeContext';

export type PVSectionHeaderProps = {
  title: string;
  kicker?: string;
  subtitle?: string;
  /** Optional icon / badge before the text stack (e.g. Creator Hub gradient tile). */
  leading?: React.ReactNode;
  rightSlot?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** When true, title/subtitle use app theme semantic section text. */
  themed?: boolean;
};

/** Screen section title stack — uppercase kicker, bold title, muted subtitle. */
export function PVSectionHeader({
  title,
  kicker,
  subtitle,
  leading,
  rightSlot,
  style,
  testID,
  themed = true,
}: PVSectionHeaderProps) {
  const theme = useMyPulseSurfaceTheme();
  const sectionText = themed ? getSectionTextStyles(theme) : null;
  const kickerStyle = themed
    ? [pvKit.sectionHeader.kicker, sectionText!.kicker]
    : pvKit.sectionHeader.kicker;
  const titleStyle = themed
    ? [pvKit.sectionHeader.title, !kicker && styles.titleNoKicker, sectionText!.title]
    : [pvKit.sectionHeader.title, !kicker && styles.titleNoKicker];
  const subtitleStyle = themed
    ? [pvKit.sectionHeader.subtitle, sectionText!.subtitle]
    : pvKit.sectionHeader.subtitle;

  return (
    <View style={[styles.row, style]} testID={testID}>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.textCol}>
        {kicker ? <Text style={kickerStyle}>{kicker}</Text> : null}
        <Text style={titleStyle}>{title}</Text>
        {subtitle ? <Text style={subtitleStyle}>{subtitle}</Text> : null}
      </View>
      {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    /** Tighter title–subtitle rhythm when a kicker is present. */
    marginBottom: spacing.lg,
  },
  leading: { marginTop: spacing.xs },
  textCol: { flex: 1, minWidth: 0 },
  right: { alignSelf: 'center' },
  titleNoKicker: { marginTop: 0 },
});
