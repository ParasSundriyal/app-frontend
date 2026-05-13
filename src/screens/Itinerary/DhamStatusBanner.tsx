import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../../theme';

export type DhamStatusEntry = {
  isOpen: boolean;
  openingDate: string;
  closingDate: string;
  daysUntilOpen: number;
};

export type DhamStatusMap = Record<string, DhamStatusEntry>;

const ORDER = ['yamunotri', 'gangotri', 'kedarnath', 'badrinath'] as const;
const LABEL: Record<string, string> = {
  yamunotri: 'Yamunotri',
  gangotri: 'Gangotri',
  kedarnath: 'Kedarnath',
  badrinath: 'Badrinath',
};

function pillStyle(
  s: DhamStatusEntry | undefined,
): { bg: string; border: string; text: string } {
  if (!s) {
    return { bg: colors.neutral[100], border: colors.border, text: colors.neutral[600] };
  }
  if (s.isOpen) {
    return { bg: '#ecfdf5', border: '#16a34a', text: '#166534' };
  }
  if (s.daysUntilOpen > 0 && s.daysUntilOpen <= 7) {
    return { bg: '#fffbeb', border: '#d97706', text: '#92400e' };
  }
  return { bg: '#fef2f2', border: '#ef4444', text: '#991b1b' };
}

function pillLabel(s: DhamStatusEntry | undefined, key: string) {
  const name = LABEL[key] || key;
  if (!s) return `${name}: —`;
  if (s.isOpen) return `${name}: Open`;
  if (s.daysUntilOpen > 0 && s.daysUntilOpen <= 7) {
    return `${name}: Opens in ${s.daysUntilOpen}d`;
  }
  return `${name}: Closed`;
}

export const DhamStatusBanner: React.FC<{ status: DhamStatusMap | null }> = ({ status }) => {
  if (!status) return null;
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Dham gates (today)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {ORDER.map((key) => {
          const s = status[key];
          const st = pillStyle(s);
          return (
            <View key={key} style={[styles.pill, { backgroundColor: st.bg, borderColor: st.border }]}>
              <Text style={[styles.pillText, { color: st.text }]}>{pillLabel(s, key)}</Text>
              {s && !s.isOpen ? (
                <Text style={styles.sub}>Opens {s.openingDate}</Text>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  title: { fontSize: typography.xs, fontWeight: '700', color: colors.neutral[600], marginBottom: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    minWidth: 120,
  },
  pillText: { fontSize: 11, fontWeight: '700' },
  sub: { fontSize: 10, color: colors.neutral[600], marginTop: 2 },
});
