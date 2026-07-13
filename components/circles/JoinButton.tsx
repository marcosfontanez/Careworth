import React, { useMemo } from 'react';
import { TouchableOpacity, Text, StyleSheet, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, pulseverse } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getPillStyle, getPillTextStyle } from '@/theme/appThemeSemantics';
import { AppThemedPill } from '@/components/theme/AppThemedPill';
import { isLightAppThemeKey, isPremiumPackThemeKey } from '@/theme/appThemes';

type Props = {
  joined: boolean;
  onToggle: () => void;
  compact?: boolean;
};

export function JoinButton({ joined, onToggle, compact }: Props) {
  const { currentTheme: theme } = useAppTheme();
  const light = isLightAppThemeKey(theme.key);
  const premiumPack = isPremiumPackThemeKey(theme.key);

  const btnStyle = useMemo(() => {
    if (!light) {
      return joined
        ? [styles.btn, styles.btnJoined, compact && styles.btnCompact, styles.btnJoinedGlow]
        : [styles.btn, compact && styles.btnCompact];
    }
    const pill = getPillStyle(theme, joined ? 'selected' : 'default');
    return [
      styles.btn,
      compact && styles.btnCompact,
      pill,
      joined ? styles.btnJoinedGlow : null,
    ];
  }, [compact, joined, light, theme]);

  const joinTextStyle = useMemo(() => {
    if (!light) return styles.txtJoin;
    return [styles.txtJoin, getPillTextStyle(theme, 'default'), { color: theme.primary, fontWeight: '800' as const }];
  }, [light, theme]);

  const joinedTextStyle = useMemo(() => {
    if (!light) return styles.txtJoined;
    return [styles.txtJoined, getPillTextStyle(theme, 'selected'), { fontWeight: '800' as const }];
  }, [light, theme]);

  const joinedIconColor = light ? theme.text : pulseverse.electricSoft;

  if (premiumPack) {
    return (
      <AppThemedPill
        theme={theme}
        label={joined ? 'Joined' : 'Join Circle'}
        selected={joined}
        onPress={onToggle}
        style={compact ? styles.retroCompact : undefined}
      />
    );
  }

  return (
    <TouchableOpacity style={btnStyle} onPress={onToggle} activeOpacity={0.88}>
      {joined ? (
        <View style={styles.joinedInner}>
          <Ionicons name="checkmark-circle" size={16} color={joinedIconColor} />
          <Text style={joinedTextStyle}>Joined</Text>
        </View>
      ) : (
        <Text style={joinTextStyle} numberOfLines={1}>
          Join Circle
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: borderRadius.button,
    borderWidth: 1.5,
    borderColor: `${pulseverse.electric}99`,
    backgroundColor: 'transparent',
    maxWidth: '100%',
  },
  btnCompact: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retroCompact: { paddingVertical: 6 },
  btnJoined: {
    borderColor: `${pulseverse.electric}BB`,
    backgroundColor: 'rgba(34,211,238,0.1)',
  },
  btnJoinedGlow: Platform.select({
    ios: {
      shadowColor: pulseverse.electric,
      shadowOpacity: 0.35,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 0 },
    },
    default: {},
  }),
  joinedInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  txtJoin: {
    color: pulseverse.electricSoft,
    fontWeight: '800',
    fontSize: 14,
  },
  txtJoined: {
    color: pulseverse.electricSoft,
    fontWeight: '800',
    fontSize: 14,
  },
});
