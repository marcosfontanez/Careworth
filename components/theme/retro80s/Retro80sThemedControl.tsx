import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { isRetro80sThemeKey } from '@/theme/appThemes';
import type { AppTheme } from '@/theme/appThemes';
import { getPillTextStyle, getThemedButtonTextColor, type PillState } from '@/theme/appThemeSemantics';

const USE_NATIVE = Platform.OS !== 'web';

export const RETRO_PILL_GRADIENT_DEFAULT = ['#1A0E42', '#12082E', '#0A0620'] as const;
export const RETRO_PILL_GRADIENT_SELECTED = ['#FF2D9A', '#8A2BE2', '#00E7FF'] as const;
export const RETRO_BTN_GRADIENT_PRIMARY = ['#FF2D9A', '#C026D3', '#00E7FF'] as const;
export const RETRO_BTN_GRADIENT_SECONDARY = ['#12082E', '#1A0E42', '#0C0628'] as const;

type ShellProps = {
  theme: AppTheme;
  variant?: 'pill' | 'button';
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

function Retro80sAnimatedShell({ theme, variant = 'pill', selected = false, style, children }: ShellProps) {
  const reduceMotion = useReduceMotion();
  const pulse = useRef(new Animated.Value(0.45)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isRetro80sThemeKey(theme.key) || reduceMotion) {
      pulse.setValue(0.55);
      return;
    }
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: variant === 'button' ? 2200 : 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(pulse, {
          toValue: 0.38,
          duration: variant === 'button' ? 2200 : 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ]),
    );
    const sweepLoop = Animated.loop(
      Animated.timing(sweep, {
        toValue: 1,
        duration: 5200,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE,
      }),
    );
    pulseLoop.start();
    if (selected || variant === 'button') sweepLoop.start();
    return () => {
      pulseLoop.stop();
      sweepLoop.stop();
    };
  }, [theme.key, reduceMotion, pulse, sweep, selected, variant]);

  if (!isRetro80sThemeKey(theme.key)) {
    return <View style={style}>{children}</View>;
  }

  const borderColor = selected ? '#00E7FF' : 'rgba(255,45,154,0.55)';

  return (
    <View style={[styles.shell, style]}>
      {!reduceMotion ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glow,
            {
              borderColor,
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.72] }),
              transform: [
                {
                  translateX: sweep.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-8, 8],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}

type PillProps = {
  theme: AppTheme;
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
};

export function Retro80sThemedPill({
  theme,
  label,
  selected = false,
  onPress,
  style,
  textStyle,
  disabled,
}: PillProps) {
  const state: PillState = selected ? 'selected' : 'default';
  const colors = selected ? RETRO_PILL_GRADIENT_SELECTED : RETRO_PILL_GRADIENT_DEFAULT;

  const inner = (
    <LinearGradient
      colors={[...colors]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.pill,
        {
          borderColor: selected ? '#00E7FF' : 'rgba(0,231,255,0.42)',
        },
        style,
      ]}
    >
      <Text style={[getPillTextStyle(theme, state), textStyle]}>{label}</Text>
    </LinearGradient>
  );

  if (!onPress) {
    return (
      <Retro80sAnimatedShell theme={theme} selected={selected} style={styles.shellOverflow}>
        {inner}
      </Retro80sAnimatedShell>
    );
  }

  return (
    <Retro80sAnimatedShell theme={theme} selected={selected} style={styles.shellOverflow}>
      <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [pressed && styles.pressed]}>
        {inner}
      </Pressable>
    </Retro80sAnimatedShell>
  );
}

type ButtonProps = {
  theme: AppTheme;
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function Retro80sThemedButton({
  theme,
  label,
  onPress,
  variant = 'primary',
  style,
  disabled,
}: ButtonProps) {
  const gradient =
    variant === 'primary' ? RETRO_BTN_GRADIENT_PRIMARY : RETRO_BTN_GRADIENT_SECONDARY;

  return (
    <Retro80sAnimatedShell theme={theme} variant="button" selected style={[styles.shellOverflow, style]}>
      <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [pressed && styles.pressed]}>
        <LinearGradient
          colors={[...gradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.button,
            {
              borderColor: variant === 'primary' ? 'rgba(255,255,255,0.25)' : 'rgba(0,231,255,0.55)',
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: getThemedButtonTextColor(theme, variant) }]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Retro80sAnimatedShell>
  );
}

export function useRetro80sThemedControls(theme: AppTheme) {
  return { isRetro80s: isRetro80sThemeKey(theme.key) };
}

const styles = StyleSheet.create({
  shell: { position: 'relative' },
  shellOverflow: { position: 'relative', overflow: 'visible' },
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    borderWidth: 1.5,
    shadowColor: '#00E7FF',
    shadowOpacity: 0.65,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  button: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  buttonText: { fontSize: 14, fontWeight: '800' },
  pressed: { opacity: 0.9 },
});
