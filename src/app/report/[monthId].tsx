import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AmountText } from '../../components/AmountText';
import { Card } from '../../components/Card';
import { categoryTotals, type CategoryTotal } from '../../domain/calc';
import { formatAmount } from '../../domain/money';
import type { Category } from '../../domain/types';
import { useT } from '../../i18n/I18nProvider';
import { categoryLabel, entriesLabel } from '../../i18n/translate';
import { useCurrency } from '../../state/AppSettingsProvider';
import { useMonthData } from '../../state/useActiveMonth';
import { colors, radius, spacing } from '../../ui/theme';

/** Month report: bachat (or overspend), and where the money went, salary and Extra separately. */
export default function ReportScreen() {
  const { monthId } = useLocalSearchParams<{ monthId: string }>();
  const t = useT();
  const currency = useCurrency();
  const { loading, month, expenses, categories, summary } = useMonthData(
    monthId === 'active' ? 'active' : Number(monthId),
  );
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const salaryRows = useMemo(() => categoryTotals(expenses, 'salary'), [expenses]);
  const extraRows = useMemo(() => categoryTotals(expenses, 'extra'), [expenses]);

  if (loading || !month) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('report.title') }} />
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.empty}>{t('error.NOT_FOUND')}</Text>}
      </View>
    );
  }

  const over = summary.bachat < 0;
  const percent =
    summary.salaryTotal > 0 ? Math.round((summary.salaryKharcha / summary.salaryTotal) * 100) : null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `${t('report.title')}: ${month.name}` }} />

      <Card style={over ? styles.overCard : undefined}>
        {over ? (
          <Text style={styles.overText}>
            {t('report.overspent', { amount: formatAmount(-summary.bachat, currency) })}
          </Text>
        ) : (
          <>
            <Text style={styles.label}>{t('report.saved')}</Text>
            <AmountText milli={summary.bachat} style={styles.saved} />
          </>
        )}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.label}>{t('home.salary')}</Text>
            <AmountText milli={summary.salaryTotal} style={styles.statValue} />
          </View>
          <View style={styles.stat}>
            <Text style={styles.label}>{t('home.totalKharcha')}</Text>
            <AmountText milli={summary.salaryKharcha} style={styles.statValue} />
          </View>
        </View>
        {percent !== null ? (
          <>
            <View style={styles.track}>
              <View
                style={[styles.fill, { width: `${Math.min(percent, 100)}%` }, over && { backgroundColor: colors.danger }]}
              />
            </View>
            <Text style={styles.percent}>{t('report.ofSalary', { percent })}</Text>
          </>
        ) : null}
      </Card>

      <Card title={t('report.salaryByCategory')}>
        <Breakdown rows={salaryRows} categoryById={categoryById} />
      </Card>

      <Card title={t('report.extraByCategory')}>
        <Breakdown rows={extraRows} categoryById={categoryById} />
      </Card>
    </ScrollView>
  );
}

/** Category totals as simple horizontal bars (plain Views, no chart library). */
function Breakdown({ rows, categoryById }: { rows: CategoryTotal[]; categoryById: Map<number, Category> }) {
  const t = useT();
  if (rows.length === 0) return <Text style={styles.empty}>{t('report.noSpending')}</Text>;
  const total = rows.reduce((s, r) => s + r.totalMilli, 0);
  const max = rows[0].totalMilli;
  return (
    <View>
      {rows.map((r) => {
        const cat = categoryById.get(r.categoryId);
        const share = Math.round((r.totalMilli / total) * 100);
        return (
          <View key={r.categoryId} style={styles.row}>
            <View style={styles.rowTop}>
              <Text style={styles.catName} numberOfLines={1}>
                {cat ? categoryLabel(t, cat) : '—'}
              </Text>
              <AmountText milli={r.totalMilli} style={styles.catAmount} />
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.bar, { width: `${Math.max((r.totalMilli / max) * 100, 2)}%` }]} />
            </View>
            <Text style={styles.catMeta}>
              {share}% · {entriesLabel(t, r.count)}
            </Text>
          </View>
        );
      })}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{t('home.totalKharcha')}</Text>
        <AmountText milli={total} style={styles.totalValue} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  empty: { color: colors.muted, paddingVertical: spacing.sm },
  label: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  saved: { fontSize: 32, fontWeight: '700', color: colors.positive, marginTop: spacing.xs },
  overCard: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  overText: { fontSize: 20, fontWeight: '700', color: colors.danger },
  statsRow: { flexDirection: 'row', marginTop: spacing.lg, gap: spacing.lg },
  stat: { flex: 1 },
  statValue: { fontSize: 17, fontWeight: '600', color: colors.text, marginTop: 2 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: spacing.lg, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  percent: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  row: { paddingVertical: spacing.sm },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  catName: { fontSize: 15, color: colors.text, fontWeight: '500', flexShrink: 1 },
  catAmount: { fontSize: 15, color: colors.text, fontWeight: '600', maxWidth: '50%' },
  barTrack: { height: 10, borderRadius: radius.sm, backgroundColor: colors.primarySoft, marginTop: spacing.xs, overflow: 'hidden' },
  bar: { height: 10, borderRadius: radius.sm, backgroundColor: colors.primary },
  catMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: spacing.sm,
    paddingTop: spacing.md,
  },
  totalLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  totalValue: { fontSize: 15, fontWeight: '700', color: colors.text },
});
