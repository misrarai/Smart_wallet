import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { BalanceCard } from '../components/BalanceCard';
import { DayExpenseList } from '../components/DayExpenseList';
import { LinkRow } from '../components/LinkRow';
import { dailyLedger } from '../domain/calc';
import { useT } from '../i18n/I18nProvider';
import { useActiveMonth } from '../state/useActiveMonth';
import { colors, spacing } from '../ui/theme';

/**
 * Salary kharcha, day by day: salary left at the top, then every salary
 * kharcha one below the other. Extra kharcha has its own screen (/extra) and
 * totals live on the Total kharcha screen.
 */
export default function DailyScreen() {
  const t = useT();
  const { loading, funds, expenses, categories, summary } = useActiveMonth();
  const days = useMemo(() => dailyLedger(funds, expenses, 'salary'), [funds, expenses]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('daily.title') }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: t('daily.title') }} />
      <DayExpenseList
        days={days}
        categories={categories}
        leftLabel={(amount) => t('daily.left', { amount })}
        header={<BalanceCard summary={summary} />}
        emptyText={t('daily.empty')}
        footer={
          <View style={styles.links}>
            <LinkRow icon="sparkles-outline" text={t('daily.openExtra')} onPress={() => router.push('/extra')} />
            {days.length > 0 ? <LinkRow icon="receipt-outline" text={t('daily.openTotal')} onPress={() => router.push('/total')} /> : null}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  links: { marginTop: spacing.xl, gap: spacing.md },
});
