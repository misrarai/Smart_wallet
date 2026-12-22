import { Redirect, router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmountText } from '../components/AmountText';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EntryRow } from '../components/EntryRow';
import { ExtraSummary } from '../components/ExtraSummary';
import { kharchaOnDate } from '../domain/calc';
import { formatDisplayDate, todayISO } from '../domain/dates';
import { useT } from '../i18n/I18nProvider';
import { categoryLabel } from '../i18n/translate';
import { useAppSettings } from '../state/AppSettingsProvider';
import { useActiveMonth } from '../state/useActiveMonth';
import { colors, radius, spacing } from '../ui/theme';

const RECENT_LIMIT = 30;

export default function HomeScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { settings } = useAppSettings();
  const { loading, month, funds, expenses, categories, summary } = useActiveMonth();
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const headerRight = () => (
    <Pressable
      onPress={() => router.push('/settings')}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={t('settings.open')}
    >
      <Text style={styles.headerIcon}>⚙️</Text>
    </Pressable>
  );

  // First launch: choose currency (and language) before anything else.
  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('app.title'), headerRight }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!month) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('app.title'), headerRight }} />
        <Text style={styles.welcome}>{t('home.noMonthTitle')}</Text>
        <Text style={styles.welcomeBody}>{t('home.noMonthBody')}</Text>
        <Button
          title={t('home.addSalary')}
          onPress={() => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'salary' } })}
          style={styles.welcomeButton}
        />
        <Button
          title={t('home.addExtra')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'extra' } })}
          style={[styles.welcomeButton, styles.addMore]}
        />
      </View>
    );
  }

  const salaryFunds = funds.filter((f) => f.source === 'salary');
  const today = kharchaOnDate(expenses, todayISO());
  const recent = expenses.slice(0, RECENT_LIMIT);

  // The Kharcha screen handles "no salary yet" (it starts on Extra and explains).
  const addKharcha = () => router.push({ pathname: '/expense/[id]', params: { id: 'new' } });

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: month.name, headerRight }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 110 + insets.bottom }]}>
        <Text style={styles.monthMeta}>{t('home.monthStarted', { date: formatDisplayDate(month.startDate) })}</Text>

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
        </Card>

        <Card>
          <View style={styles.inline}>
            <Text style={styles.label}>{t('home.todayKharcha')}</Text>
            <AmountText milli={today} style={styles.statValue} />
          </View>
        </Card>

        <Card
          title={t('home.extraCard')}
          right={<Text style={styles.chevron}>›</Text>}
          onPress={() => router.push('/extra')}
        >
          <ExtraSummary
            addedMilli={summary.extraTotal}
            spentMilli={summary.extraKharcha}
            remainingMilli={summary.extraBaqi}
          />
        </Card>

        <Card title={t('home.monthCard')}>
          <View style={styles.buttonRow}>
            <Button
              title={t('home.report')}
              variant="secondary"
              onPress={() => router.push({ pathname: '/report/[monthId]', params: { monthId: String(month.id) } })}
              style={styles.flex}
            />
            <Button
              title={t('home.history')}
              variant="secondary"
              onPress={() => router.push('/history')}
              style={styles.flex}
            />
          </View>
          <Button title={t('home.newMonth')} onPress={() => router.push('/month/new')} style={styles.addMore} />
        </Card>

        <Card title={t('home.recentKharcha')}>
          {recent.length === 0 ? (
            <Text style={styles.empty}>{t('home.noKharchaYet')}</Text>
          ) : (
            recent.map((e) => {
              const cat = categoryById.get(e.categoryId);
              return (
                <EntryRow
                  key={e.id}
                  title={cat ? categoryLabel(t, cat) : '—'}
                  date={e.date}
                  note={e.note}
                  amountMilli={e.amountMilli}
                  badge={e.source === 'extra' ? t('source.extra') : undefined}
                  onPress={() => router.push({ pathname: '/expense/[id]', params: { id: String(e.id) } })}
                />
              );
            })
          )}
        </Card>

        <Card title={t('home.salaryEntries')}>
          {salaryFunds.length === 0 ? (
            <Text style={styles.empty}>{t('home.noSalaryYet')}</Text>
          ) : (
            salaryFunds.map((f) => (
              <EntryRow
                key={f.id}
                title={t('source.salary')}
                date={f.date}
                note={f.note}
                amountMilli={f.amountMilli}
                onPress={() => router.push({ pathname: '/fund/[id]', params: { id: String(f.id) } })}
              />
            ))
          )}
          <Button
            title={t('home.addMoreSalary')}
            variant="secondary"
            onPress={() => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'salary' } })}
            style={styles.addMore}
          />
        </Card>
      </ScrollView>

      <Pressable
        onPress={addKharcha}
        style={({ pressed }) => [styles.fab, { bottom: spacing.lg + insets.bottom }, pressed && styles.fabPressed]}
        accessibilityRole="button"
        accessibilityLabel={t('home.addKharcha')}
      >
        <Text style={styles.fabText}>{t('home.addKharcha')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  welcome: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  welcomeBody: { fontSize: 16, color: colors.muted, textAlign: 'center', marginBottom: spacing.xl },
  welcomeButton: { alignSelf: 'stretch' },
  content: { padding: spacing.lg },
  monthMeta: { color: colors.muted, marginBottom: spacing.md, textAlign: 'center' },
  label: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  bachat: { fontSize: 34, fontWeight: '700', color: colors.positive, marginTop: spacing.xs },
  statsRow: { flexDirection: 'row', marginTop: spacing.lg, gap: spacing.lg },
  stat: { flex: 1 },
  statValue: { fontSize: 18, fontWeight: '600', color: colors.text, marginTop: 2 },
  inline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  empty: { color: colors.muted, paddingVertical: spacing.sm },
  addMore: { marginTop: spacing.md },
  buttonRow: { flexDirection: 'row', gap: spacing.md },
  chevron: { fontSize: 22, color: colors.muted, lineHeight: 22 },
  headerIcon: { fontSize: 22, paddingHorizontal: spacing.xs },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    left: spacing.lg,
    minHeight: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  fabPressed: { opacity: 0.85 },
  fabText: { color: colors.primaryText, fontSize: 18, fontWeight: '700' },
});
