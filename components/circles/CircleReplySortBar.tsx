import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { borderRadius } from '@/theme';
import { useAppTheme } from '@/hooks/useAppTheme';

export type CircleReplySort = 'new' | 'top' | 'helpful';

const OPTIONS: { key: CircleReplySort; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'top', label: 'Top' },
  { key: 'helpful', label: 'Helpful' },
];

type Props = {
  active: CircleReplySort;
  accent: string;
  onSelect: (sort: CircleReplySort) => void;
};

export function CircleReplySortBar({ active, accent, onSelect }: Props) {
  const { currentTheme: theme } = useAppTheme();
  const ui = useMemo(
    () => ({
      row: { borderBottomColor: theme.divider },
      label: { color: theme.textMuted },
      chip: { borderColor: theme.border, backgroundColor: theme.chipBackground },
      chipText: { color: theme.textMuted },
    }),
    [theme],
  );

  return (
    <View style={[styles.row, ui.row]}>
      <Text style={[styles.label, ui.label]}>Sort replies</Text>
      <View style={styles.chips}>
        {OPTIONS.map((opt) => {
          const isActive = active === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              onPress={() => onSelect(opt.key)}
              style={[
                styles.chip,
                ui.chip,
                isActive && { borderColor: accent, backgroundColor: `${accent}18` },
              ]}
            >
              <Text style={[styles.chipText, ui.chipText, isActive && { color: accent, fontWeight: '700' }]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: 13, fontWeight: '600' },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
});
