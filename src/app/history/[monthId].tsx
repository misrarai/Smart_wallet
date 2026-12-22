import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EntryRow } from '../../components/EntryRow';
import { ExtraSummary } from '../../components/ExtraSummary';
import { formatDisplayDate } from '../../domain/dates';
import { useT } from '../../i18n/I18nProvider';
import { categoryLabel } from '../../i18n/translate';
import { categoryIcon } from '../../ui/categoryIcons';
import { useMonthData } from '../../state/useActiveMonth';
import { colors, spacing } from '../../ui/theme';

/** One past month, read-only: totals, every Paise and Kharcha entry, and its Extra summary. */
export default function HistoryMonthScreen() {
  const { monthId } = useLocalSearchParams<{ monthId: string }>();
  const t = useT();
  const { loading, month, funds, expenses, categories, summary } = useMonthData(Number(monthId));
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  if (loading || !month) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('history.title') }} />
        {loading ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.empty}>{t('error.NOT_FOUND')}</Text>}
      </View>
    );
  }

  const salaryFunds = funds.filter((f) => f.source === 'salary');
  const extraFunds = funds.filter((f) => f.source === 'extra');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: month.name }} />
      <Text style={styles.meta}>
        {t('history.range', {
          start: formatDisplayDate(month.startDate),
          end: month.endDate ? formatDisplayDate(month.endDate) : '…',
        })}
      </Text>
      {month.status === 'closed' ? <Text style={styles.closed}>{t('history.closed')}</Text> : null}

      <Card>
        <Text style={styles.label}>{t('home.bachat')}</Text>
        <AmountText milli={summary.bachat} style={styles.bachat} />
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
        <Button
          title={t('home.report')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/report/[monthId]', params: { monthId: String(month.id) } })}
          style={styles.button}
        />
      </Card>

      <Card title={t('home.extraCard')}>
        <ExtraSummary addedMilli={summary.extraTotal} spentMilli={summary.extraKharcha} remainingMilli={summary.extraBaqi} />
      </Card>

      <Card title={t('home.salaryEntries')}>
        {salaryFunds.length === 0 ? <Text style={styles.empty}>{t('home.noSalaryYet')}</Text> : null}
        {salaryFunds.map((f) => (
          <EntryRow key={f.id} icon="wallet-outline" title={t('source.salary')} date={f.date} note={f.note} amountMilli={f.amountMilli} />
        ))}
      </Card>

      {extraFunds.length > 0 ? (
        <Card title={t('extra.deposits')}>
          {extraFunds.map((f) => (
            <EntryRow key={f.id} icon="sparkles-outline" title={t('source.extra')} date={f.date} note={f.note} amountMilli={f.amountMilli} />
          ))}
        </Card>
      ) : null}

      <Card title={t('home.recentKharcha')}>
        {expenses.length === 0 ? <Text style={styles.empty}>{t('report.noSpending')}</Text> : null}
        {expenses.map((e) => {
          const cat = categoryById.get(e.categoryId);
          return (
            <EntryRow
              key={e.id}
              icon={categoryIcon(cat)}
              title={cat ? categoryLabel(t, cat) : '—'}
              date={e.date}
              note={e.note}
              amountMilli={e.amountMilli}
              badge={e.source === 'extra' ? t('source.extra') : undefined}
            />
          );
        })}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  meta: { color: colors.muted, textAlign: 'center' },
  closed: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 2, marginBottom: spacing.md },
  label: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  bachat: { fontSize: 22, fontWeight: '700', color: colors.positive, marginTop: spacing.xs },
  statsRow: { flexDirection: 'row', marginTop: spacing.lg, gap: spacing.lg },
  stat: { flex: 1 },
  statValue: { fontSize: 17, fontWeight: '600', color: colors.text, marginTop: 2 },
  button: { marginTop: spacing.lg },
  empty: { color: colors.muted, paddingVertical: spacing.sm },
});
