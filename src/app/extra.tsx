import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ExtraBalanceCard } from '../components/BalanceCard';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DayExpenseList } from '../components/DayExpenseList';
import { EntryRow } from '../components/EntryRow';
import { LinkRow } from '../components/LinkRow';
import { dailyLedger } from '../domain/calc';
import { useT } from '../i18n/I18nProvider';
import { useActiveMonth } from '../state/useActiveMonth';
import { colors, spacing } from '../ui/theme';

const EXTRA_TINT = { background: '#EEF2FF', color: '#4F46E5' };

/**
 * Extra portion, kept apart from salary: Extra left at the top, then every
 * Extra kharcha day by day (each one is deducted from Extra, never from
 * salary), then the Extra money added this month.
 */
export default function ExtraScreen() {
  const t = useT();
  const { loading, month, funds, expenses, categories, summary } = useActiveMonth();
  const days = useMemo(() => dailyLedger(funds, expenses, 'extra'), [funds, expenses]);
  const deposits = funds.filter((f) => f.source === 'extra');

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('extra.title') }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const header = (
    <View>
      <ExtraBalanceCard summary={summary} />
      {month ? (
        <View style={styles.actions}>
          <Button
            title={t('extra.addKharcha')}
            onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new', source: 'extra' } })}
            style={styles.action}
          />
          <Button
            title={t('extra.addMoney')}
            variant="secondary"
            onPress={() => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'extra' } })}
            style={styles.action}
          />
        </View>
      ) : null}
      <Text style={styles.sectionTitle}>{t('extra.kharchaList')}</Text>
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      <Card title={t('extra.deposits')}>
        {deposits.length === 0 ? (
          <Text style={styles.empty}>{t('extra.noDeposits')}</Text>
        ) : (
          deposits.map((f) => (
            <EntryRow
              key={f.id}
              title={t('source.extra')}
              icon="sparkles-outline"
              date={f.date}
              note={f.note}
              amountMilli={f.amountMilli}
              onPress={() => router.push({ pathname: '/fund/[id]', params: { id: String(f.id) } })}
            />
          ))
        )}
        <Text style={styles.info}>{t('extra.info')}</Text>
      </Card>
      {days.length > 0 ? <LinkRow icon="receipt-outline" text={t('daily.openTotal')} onPress={() => router.push('/total')} /> : null}
    </View>
  );

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: t('extra.title') }} />
      <DayExpenseList
        days={days}
        categories={categories}
        leftLabel={(amount) => t('extra.dayLeft', { amount })}
        tint={EXTRA_TINT}
        header={header}
        footer={footer}
        emptyText={t('extra.noKharcha')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  action: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.xl, paddingHorizontal: spacing.xs },
  footer: { marginTop: spacing.xl, gap: spacing.md },
  empty: { color: colors.muted, paddingVertical: spacing.sm },
  info: { color: colors.muted, fontSize: 13, marginTop: spacing.md },
});
