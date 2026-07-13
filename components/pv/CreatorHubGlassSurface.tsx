import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppThemedCardShell } from '@/components/theme/AppThemedCardShell';
import { CreatorHubGlassBackdrop } from '@/components/pv/CreatorHubGlassBackdrop';

type Props = {
  children: React.ReactNode;
  borderRadius: number;
  blurIntensity?: number;
  blurEnabled?: boolean;
  themed?: boolean;
  style?: StyleProp<ViewStyle>;
  overflow?: 'hidden' | 'visible';
};

/**
 * Frosted glass card + Retro 80s traveling neon rim when that theme is active.
 * Drop-in for Creator Hub, Live hub, and shop-adjacent tiles.
 */
export function CreatorHubGlassSurface({
  children,
  borderRadius,
  blurIntensity = 28,
  blurEnabled = true,
  themed = true,
  style,
  overflow = 'hidden',
}: Props) {
  return (
    <AppThemedCardShell borderRadius={borderRadius} style={style}>
      <View style={[styles.inner, { borderRadius, overflow }]}>
        <CreatorHubGlassBackdrop
          borderRadius={borderRadius}
          blurIntensity={blurIntensity}
          blurEnabled={blurEnabled}
          themed={themed}
        />
        {children}
      </View>
    </AppThemedCardShell>
  );
}

const styles = StyleSheet.create({
  inner: {
    position: 'relative',
  },
});
