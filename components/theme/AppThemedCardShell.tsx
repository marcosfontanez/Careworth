import React, { useCallback, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Retro80sTravelingBorder } from '@/components/theme/retro80s/Retro80sTravelingBorder';
import { HealthcareHorrorStoriesBloodDrip } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesBloodDrip';
import { HealthcareHorrorStoriesCardEkgBaseline } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesCardEkgBaseline';
import { HealthcareHorrorStoriesCardGradient } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesCardGradient';
import { HealthcareHorrorStoriesCornerPulseCard } from '@/components/theme/healthcareHorrorStories/HealthcareHorrorStoriesCornerPulseCard';
import { useAppTheme } from '@/hooks/useAppTheme';
import { isHealthcareHorrorStoriesThemeKey, isRetro80sThemeKey, type AppTheme } from '@/theme/appThemes';

type Props = {
  children: React.ReactNode;
  /** Defaults to active app theme from store. */
  theme?: AppTheme;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  active?: boolean;
  variant?: 'card' | 'pill' | 'cta';
};

/**
 * Wraps cards with premium pack FX when active:
 * - Retro 80s: traveling neon perimeter
 * - Horror: pulsing corner lights + occasional blood drip (no perimeter sweep)
 */
export function AppThemedCardShell({
  children,
  theme: themeProp,
  borderRadius = 20,
  style,
  active = true,
}: Props) {
  const { currentTheme } = useAppTheme();
  const theme = themeProp ?? currentTheme;
  const [box, setBox] = useState({ w: 0, h: 0 });
  const isHorror = isHealthcareHorrorStoriesThemeKey(theme.key);
  const isRetro = isRetro80sThemeKey(theme.key);

  const onLayout = useCallback((w: number, h: number) => {
    if (w < 8 || h < 8) return;
    const rw = Math.round(w);
    const rh = Math.round(h);
    setBox((prev) => (prev.w !== rw || prev.h !== rh ? { w: rw, h: rh } : prev));
  }, []);

  if (!isRetro && !isHorror) {
    return <View style={style}>{children}</View>;
  }

  return (
    <View
      style={[styles.shell, style]}
      collapsable={false}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        onLayout(width, height);
      }}
    >
      {active && box.w > 8 && box.h > 8 && isHorror ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { borderRadius, overflow: 'hidden', zIndex: 0 },
          ]}
        >
          <HealthcareHorrorStoriesCardGradient
            width={box.w}
            height={box.h}
            borderRadius={borderRadius}
            theme={theme}
          />
        </View>
      ) : null}
      <View style={styles.content}>{children}</View>
      {active && box.w > 8 && box.h > 8 ? (
        isHorror ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.fxLayer]}>
            <HealthcareHorrorStoriesCornerPulseCard
              width={box.w}
              height={box.h}
              borderRadius={borderRadius}
            />
            <HealthcareHorrorStoriesCardEkgBaseline width={box.w} height={box.h} />
            <HealthcareHorrorStoriesBloodDrip width={box.w} height={box.h} />
          </View>
        ) : (
          <Retro80sTravelingBorder
            width={box.w}
            height={box.h}
            borderRadius={borderRadius}
            variant="rect"
          />
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    position: 'relative',
    overflow: 'visible',
  },
  content: {
    position: 'relative',
    zIndex: 1,
  },
  fxLayer: {
    zIndex: 12,
    elevation: 12,
  },
});
