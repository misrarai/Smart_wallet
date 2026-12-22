import { router, Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountText } from '../../components/AmountText';
import { listClosedMonthSummaries, type MonthWithSummary } from '../../db/months';
import { formatDisplayDate } from '../../domain/dates';
import { useT } from '../../i18n/I18nProvider';
import { colors, radius, spacing } from '../../ui/theme';

/** Past (closed) months, newest first, with their salary, kharcha and bachat. */
export default function HistoryScreen() {
  const db = useSQLiteContext();
  const t = useT();
  const [months, setMonths] = useState<MonthWithSummary[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      listClosedMonthSummaries(db).then(setMonths);
    }, [db]),
  );

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: t('history.title') }} />
      {months === null ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={months}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.content}
          ListEmptyComponent={<Text style={styles.empty}>{t('history.empty')}</Text>}
          renderItem={({ item: m }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/history/[monthId]', params: { monthId: String(m.id) } })}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <View style={styles.headerRow}>
                <Text style={styles.name}>{m.name}</Text>
                <Text style={styles.chevron}>›</Text>
              </View>
              <Text style={styles.range}>
                {t('history.range', {
                  start: formatDisplayDate(m.startDate),
                  end: m.endDate ? formatDisplayDate(m.endDate) : '…',
                })}
              </Text>
              <View style={styles.stats}>
                <Stat label={t('home.salary')} milli={m.summary.salaryTotal} />
                <Stat label={t('home.totalKharcha')} milli={m.summary.salaryKharcha} />
                <Stat label={t('home.bachat')} milli={m.summary.bachat} highlight />
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

function Stat({ label, milli, highlight }: { label: string; milli: number; highlight?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.label}>{label}</Text>
      <AmountText milli={milli} style={[styles.value, highlight && styles.bachat]} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl * 2, lineHeight: 22, paddingHorizontal: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.85 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  chevron: { fontSize: 22, color: colors.muted },
  range: { color: colors.muted, fontSize: 13, marginTop: 2 },
  stats: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  stat: { flex: 1 },
  label: { fontSize: 12, color: colors.muted, fontWeight: '500' },
  value: { fontSize: 15, fontWeight: '600', color: colors.text, marginTop: 2 },
  bachat: { color: colors.positive },
});
