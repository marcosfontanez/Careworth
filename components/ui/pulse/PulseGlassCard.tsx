import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getHealthcareHorrorCardGradientColors } from '@/theme/appThemeSemantics';
import { isHealthcareHorrorStoriesThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';
import { pulseColors, pulseGradients, pulseRadius, pulseShadows, pulseSpacing } from '@/lib/theme/pulseTheme';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  /** Stronger cyan rim for featured hierarchy. */
  featured?: boolean;
  /** Stretch card body for flex children (Live Studio chat tab). */
  fill?: boolean;
};

/** Glass card preset — blur-like layered fill with restrained cyan rim. */
export function PulseGlassCard({ children, style, padded = true, featured = false, fill = false }: Props) {
  const { currentTheme } = useAppTheme();
  const premiumPack = isPremiumPackThemeKey(currentTheme.key);
  const horrorPack = isHealthcareHorrorStoriesThemeKey(currentTheme.key);
  const radius = pulseRadius.card;
  const bodyGradient: readonly [string, string, ...string[]] = horrorPack
    ? getHealthcareHorrorCardGradientColors(currentTheme)
    : [...pulseGradients.secondaryVeil];

  const card = (
    <View
      style={[
        styles.wrap,
        featured && styles.featured,
        fill && styles.wrapFill,
        pulseShadows.card,
        horrorPack && { backgroundColor: 'transparent', borderColor: currentTheme.border },
        !premiumPack ? style : null,
      ]}
    >
      <LinearGradient colors={bodyGradient} style={[styles.fill, fill && styles.fillFlex]}>
        {!horrorPack ? (
          <LinearGradient colors={[...pulseGradients.glassTop]} style={styles.topVeil} pointerEvents="none" />
        ) : null}
        <View style={[padded ? styles.padded : undefined, fill && styles.paddedFill]}>{children}</View>
      </LinearGradient>
    </View>
  );

  if (premiumPack) {
    return (
      <AppThemedCardShell theme={currentTheme} borderRadius={radius} style={style}>
        {card}
      </AppThemedCardShell>
    );
  }

  return card;
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: pulseRadius.card,
    borderWidth: 1,
    borderColor: pulseColors.borderStrong,
    overflow: 'hidden',
    backgroundColor: pulseColors.glass,
  },
  wrapFill: { flex: 1, minHeight: 0 },
  featured: {
    borderColor: pulseColors.borderAccent,
    ...pulseShadows.glowTeal,
  },
  fill: { overflow: 'hidden' },
  fillFlex: { flex: 1, minHeight: 0 },
  topVeil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 48,
  },
  padded: { padding: pulseSpacing.lg },
  paddedFill: { flex: 1, minHeight: 0 },
});
