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
import { isHealthcareHorrorStoriesThemeKey, type AppTheme } from '@/theme/appThemes';
import { getPillTextStyle, getThemedButtonTextColor, type PillState } from '@/theme/appThemeSemantics';

const USE_NATIVE = Platform.OS !== 'web';
const HORROR_PILL_DEFAULT = ['#0E1612', '#081210', '#050806'] as const;
const HORROR_PILL_SELECTED = ['#2A0A12', '#1A0810', '#120610'] as const;
const HORROR_CRIMSON = '#D81E3A';
const HORROR_MEDICAL_GREEN = '#42B892';
const HORROR_BTN_GRADIENT_PRIMARY = ['#D81E3A', '#7F1530', '#0B1812'] as const;
const HORROR_BTN_GRADIENT_SECONDARY = ['#0E1612', '#081210', '#050806'] as const;

type PillProps = {
  theme: AppTheme;
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
};

function startShellHeartbeat(pulse: Animated.Value) {
  return Animated.loop(
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE }),
      Animated.timing(pulse, { toValue: 0.4, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: USE_NATIVE }),
      Animated.timing(pulse, { toValue: 0.92, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE }),
      Animated.timing(pulse, { toValue: 0.34, duration: 880, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE }),
    ]),
  );
}

function triggerFlatlinePress(pulse: Animated.Value) {
  pulse.stopAnimation();
  Animated.sequence([
    Animated.timing(pulse, { toValue: 0.08, duration: 70, useNativeDriver: USE_NATIVE }),
    Animated.timing(pulse, { toValue: 1.05, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE }),
    Animated.timing(pulse, { toValue: 0.55, duration: 220, easing: Easing.inOut(Easing.sin), useNativeDriver: USE_NATIVE }),
  ]).start();
}

function HorrorAnimatedShell({
  theme,
  selected = false,
  style,
  children,
  enableFlatlinePress = false,
}: {
  theme: AppTheme;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  enableFlatlinePress?: boolean;
}) {
  const reduceMotion = useReduceMotion();
  const pulse = useRef(new Animated.Value(0.45)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!isHealthcareHorrorStoriesThemeKey(theme.key) || reduceMotion) {
      pulse.setValue(0.55);
      return;
    }
    loopRef.current?.stop();
    loopRef.current = selected
      ? startShellHeartbeat(pulse)
      : Animated.loop(
          Animated.sequence([
            Animated.timing(pulse, {
              toValue: 0.62,
              duration: 3200,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: USE_NATIVE,
            }),
            Animated.timing(pulse, {
              toValue: 0.3,
              duration: 3200,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: USE_NATIVE,
            }),
          ]),
        );
    loopRef.current.start();
    return () => loopRef.current?.stop();
  }, [theme.key, reduceMotion, pulse, selected]);

  if (!isHealthcareHorrorStoriesThemeKey(theme.key)) {
    return <View style={style}>{children}</View>;
  }

  const wrappedChild =
    enableFlatlinePress && !reduceMotion && React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement<{ onPressIn?: () => void }>, {
          onPressIn: () => {
            triggerFlatlinePress(pulse);
          },
        })
      : children;

  return (
    <View style={[styles.shell, style]}>
      {!reduceMotion ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glow,
            {
              borderColor: selected ? HORROR_CRIMSON : 'rgba(66,184,146,0.28)',
              shadowColor: selected ? HORROR_CRIMSON : HORROR_MEDICAL_GREEN,
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: selected ? [0.42, 0.92] : [0.2, 0.4],
              }),
            },
          ]}
        />
      ) : null}
      {wrappedChild}
    </View>
  );
}

export function HealthcareHorrorStoriesThemedPill({
  theme,
  label,
  selected = false,
  onPress,
  style,
  textStyle,
  disabled,
}: PillProps) {
  const state: PillState = selected ? 'selected' : 'default';
  const colors = selected ? HORROR_PILL_SELECTED : HORROR_PILL_DEFAULT;

  const inner = (
    <LinearGradient
      colors={[...colors]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.pill,
        { borderColor: selected ? HORROR_CRIMSON : 'rgba(66,184,146,0.38)' },
        style,
      ]}
    >
      <Text style={[getPillTextStyle(theme, state), textStyle]}>{label}</Text>
    </LinearGradient>
  );

  if (!onPress) {
    return (
      <HorrorAnimatedShell theme={theme} selected={selected} style={styles.shellOverflow}>
        {inner}
      </HorrorAnimatedShell>
    );
  }

  return (
    <HorrorAnimatedShell theme={theme} selected={selected} style={styles.shellOverflow} enableFlatlinePress>
      <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [pressed && styles.pressed]}>
        {inner}
      </Pressable>
    </HorrorAnimatedShell>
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

export function HealthcareHorrorStoriesThemedButton({
  theme,
  label,
  onPress,
  variant = 'primary',
  style,
  disabled,
}: ButtonProps) {
  const gradient =
    variant === 'primary' ? HORROR_BTN_GRADIENT_PRIMARY : HORROR_BTN_GRADIENT_SECONDARY;

  return (
    <HorrorAnimatedShell theme={theme} selected style={[styles.shellOverflow, style]} enableFlatlinePress>
      <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [pressed && styles.pressed]}>
        <LinearGradient
          colors={[...gradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.button,
            {
              borderColor:
                variant === 'primary' ? 'rgba(66,184,146,0.55)' : 'rgba(66,184,146,0.38)',
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: getThemedButtonTextColor(theme, variant) }]}>
            {label}
          </Text>
        </LinearGradient>
      </Pressable>
    </HorrorAnimatedShell>
  );
}

const styles = StyleSheet.create({
  shell: { position: 'relative' },
  shellOverflow: { position: 'relative', overflow: 'visible' },
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    borderWidth: 1.5,
    shadowOpacity: 0.55,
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
  pressed: { opacity: 0.88 },
});
