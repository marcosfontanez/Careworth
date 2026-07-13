import React from 'react';
import { StyleSheet, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CreatorHubGlassSurface } from '@/components/pv/CreatorHubGlassSurface';

type Props = {
  children: React.ReactNode;
  borderRadius: number;
  blurIntensity?: number;
  accent: string;
  sheenHeight?: number;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
  accessibilityLabel: string;
};

function TileTopSheen({
  accent,
  radius,
  height = 5,
}: {
  accent: string;
  radius: number;
  height?: number;
}) {
  return (
    <LinearGradient
      colors={[`${accent}EE`, `${accent}38`, `${accent}00`]}
      locations={[0, 0.42, 1]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      pointerEvents="none"
      style={[
        styles.tileTopSheen,
        {
          height,
          borderTopLeftRadius: radius,
          borderTopRightRadius: radius,
        },
      ]}
    />
  );
}

/** Creator Hub tile — glass fill + Retro 80s traveling rim when theme is active. */
export function CreatorHubPressTile({
  children,
  borderRadius,
  blurIntensity = 28,
  accent,
  sheenHeight,
  style,
  onPress,
  accessibilityLabel,
}: Props) {
  return (
    <CreatorHubGlassSurface
      borderRadius={borderRadius}
      blurIntensity={blurIntensity}
      style={style}
    >
      <TouchableOpacity
        style={styles.press}
        activeOpacity={0.88}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        <TileTopSheen accent={accent} radius={borderRadius} height={sheenHeight} />
        {children}
      </TouchableOpacity>
    </CreatorHubGlassSurface>
  );
}

const styles = StyleSheet.create({
  press: {
    position: 'relative',
    zIndex: 2,
  },
  tileTopSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
});
