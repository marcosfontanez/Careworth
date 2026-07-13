import React from 'react';
import { StyleSheet, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, pulseverse, pvKit } from '@/theme';
import { useMyPulseSurfaceTheme } from '@/contexts/ProfileRenderThemeContext';

export type PVPageBackgroundProps = {
  children: React.ReactNode;
  /** Optional solid/gradient base behind texture (default: PulseVerse screen gradient) */
  baseColors?: readonly string[];
  style?: StyleProp<ViewStyle>;
  /** When true, uses the user-selected app theme (My Pulse, Live, Circles). */
  themed?: boolean;
};

/** Full-screen foundation: brand navy base + subtle top cyan wash + bottom depth. */
export function PVPageBackground({
  children,
  baseColors,
  style,
  themed = false,
}: PVPageBackgroundProps) {
  const currentTheme = useMyPulseSurfaceTheme();
  const resolvedBase =
    baseColors ??
    (themed ? currentTheme.pageGradient : pulseverse.screenGradient);
  const textureTop = themed ? currentTheme.textureTop : pvKit.page.textureTop;
  const textureMid = themed ? currentTheme.textureMid : pvKit.page.textureMid;
  const textureBottom = themed ? currentTheme.textureBottom : pvKit.page.textureBottom;
  const fillBg = themed ? currentTheme.background : colors.dark.bg;

  return (
    <LinearGradient
      colors={[...resolvedBase] as [ColorValue, ColorValue, ...ColorValue[]]}
      style={[styles.fill, { backgroundColor: fillBg }, style]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
    >
      <LinearGradient
        colors={[textureTop, textureMid, textureBottom]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        pointerEvents="none"
      />
      <View style={styles.content}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.dark.bg },
  content: { flex: 1 },
});
