import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EntryRow } from '../components/EntryRow';
import { ExtraSummary } from '../components/ExtraSummary';
import { useT } from '../i18n/I18nProvider';
import { categoryLabel } from '../i18n/translate';
import { useActiveMonth } from '../state/useActiveMonth';
import { colors, spacing } from '../ui/theme';

/** Extra detail: money put in, what it was spent on, and what is left (this month). */
export default function ExtraScreen() {
  const t = useT();
  const { loading, month, funds, expenses, categories, summary } = useActiveMonth();
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const deposits = funds.filter((f) => f.source === 'extra');
  const spending = expenses.filter((e) => e.source === 'extra');

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('extra.title') }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('extra.title') }} />

      <Card>
        <ExtraSummary
          addedMilli={summary.extraTotal}
          spentMilli={summary.extraKharcha}
          remainingMilli={summary.extraBaqi}
          large
        />
        <Text style={styles.info}>{t('extra.info')}</Text>
      </Card>

      <Card title={t('extra.deposits')}>
        {deposits.length === 0 ? (
          <Text style={styles.empty}>{t('extra.noDeposits')}</Text>
        ) : (
          deposits.map((f) => (
            <EntryRow
              key={f.id}
              title={t('source.extra')}
              date={f.date}
              note={f.note}
              amountMilli={f.amountMilli}
              onPress={() => router.push({ pathname: '/fund/[id]', params: { id: String(f.id) } })}
            />
          ))
        )}
        <Button
          title={t('extra.addMoney')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'extra' } })}
          style={styles.button}
        />
      </Card>

      <Card title={t('extra.kharchaList')}>
        {spending.length === 0 ? (
          <Text style={styles.empty}>{t('extra.noKharcha')}</Text>
        ) : (
          spending.map((e) => {
            const cat = categoryById.get(e.categoryId);
            return (
              <EntryRow
                key={e.id}
                title={cat ? categoryLabel(t, cat) : '—'}
                date={e.date}
                note={e.note}
                amountMilli={e.amountMilli}
                onPress={() => router.push({ pathname: '/expense/[id]', params: { id: String(e.id) } })}
              />
            );
          })
        )}
        {month ? (
          <Button
            title={t('extra.addKharcha')}
            variant="secondary"
            onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new', source: 'extra' } })}
            style={styles.button}
          />
        ) : null}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  info: { color: colors.muted, fontSize: 13, marginTop: spacing.md },
  empty: { color: colors.muted, paddingVertical: spacing.sm },
  button: { marginTop: spacing.md },
});
