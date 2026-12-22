import { Redirect, router, Stack, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MenuButton } from '../components/AppShell';
import { AmountText } from '../components/AmountText';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Hero, heroText } from '../components/Hero';
import { formatDisplayDate } from '../domain/dates';
import { formatAmount } from '../domain/money';
import type { TranslationKey } from '../i18n/en';
import { useT } from '../i18n/I18nProvider';
import { entriesLabel } from '../i18n/translate';
import { useAppSettings, useCurrency } from '../state/AppSettingsProvider';
import { useLayout } from '../state/LayoutProvider';
import { useActiveMonth } from '../state/useActiveMonth';
import { colors, radius, shadow, spacing } from '../ui/theme';
import { Icon, type IconName } from '../ui/Icon';

const SHORTCUTS: readonly { key: TranslationKey; icon: IconName; tint: string; color: string; href: Href }[] = [
  { key: 'nav.daily', icon: 'calendar-outline', tint: '#EAF1FF', color: '#2563EB', href: '/daily' },
  { key: 'nav.total', icon: 'receipt-outline', tint: '#FEF3C7', color: '#D97706', href: '/total' },
  { key: 'nav.report', icon: 'bar-chart-outline', tint: '#ECFDF5', color: '#16A34A', href: { pathname: '/report/[monthId]', params: { monthId: 'active' } } },
  { key: 'nav.history', icon: 'time-outline', tint: '#F3E8FF', color: '#7C3AED', href: '/history' },
];

/**
 * Dashboard: this month's income (Salary and Extra) on the blue hero card,
 * the list of money added, and shortcuts. Spending lives on its own screens.
 */
export default function HomeScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const currency = useCurrency();
  const { wide } = useLayout();
  const { settings } = useAppSettings();
  const { loading, month, funds, summary } = useActiveMonth();

  const headerLeft = () => <MenuButton />;
  const headerRight = () => (
    <Pressable
      onPress={() => router.push('/settings')}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={t('settings.open')}
    >
      <Icon name="settings-outline" size={22} color={colors.text} style={styles.headerIcon} />
    </Pressable>
  );

  // First launch: choose currency (and language) before anything else.
  if (!settings.onboarded) return <Redirect href="/onboarding" />;

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('app.title'), headerRight, headerLeft }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const addSalary = () => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'salary' } });
  const addExtra = () => router.push({ pathname: '/fund/[id]', params: { id: 'new', source: 'extra' } });

  if (!month) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('app.title'), headerRight, headerLeft }} />
        <View style={styles.welcomeIcon}>
          <Icon name="wallet" size={34} color={colors.primary} />
        </View>
        <Text style={styles.welcome}>{t('home.noMonthTitle')}</Text>
        <Text style={styles.welcomeBody}>{t('home.noMonthBody')}</Text>
        <Button title={t('home.addSalary')} onPress={addSalary} style={styles.welcomeButton} />
        <Button title={t('home.addExtra')} variant="secondary" onPress={addExtra} style={[styles.welcomeButton, styles.gapTop]} />
      </View>
    );
  }

  const salaryCount = funds.filter((f) => f.source === 'salary').length;

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: month.name, headerRight, headerLeft }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 110 + insets.bottom }]}>
        <Hero>
          <View style={styles.heroTop}>
            <Text style={heroText.label}>{t('home.incomeTitle')}</Text>
            <Text style={heroText.small}>{t('home.monthStarted', { date: formatDisplayDate(month.startDate) })}</Text>
          </View>
          <AmountText milli={summary.salaryTotal + summary.extraTotal} style={heroText.big} colorNegative={false} />

          <View style={[styles.glassRow, !wide && styles.glassRowNarrow]}>
            <View style={styles.glass}>
              <View style={styles.glassHead}>
                <View style={styles.glassTitle}>
                  <Icon name="wallet-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.glassLabel}>{t('source.salary')}</Text>
                </View>
              </View>
              <AmountText milli={summary.salaryTotal} style={styles.glassAmount} colorNegative={false} />
              <Text style={styles.glassMeta}>{entriesLabel(t, salaryCount)}</Text>
              <Pressable onPress={addSalary} style={styles.glassButton} accessibilityRole="button">
                <Text style={styles.glassButtonText}>{t('home.addSalaryShort')}</Text>
              </Pressable>
            </View>
            <View style={styles.glass}>
              <Pressable onPress={() => router.push('/extra')} accessibilityRole="button" style={styles.glassHead}>
                <View style={styles.glassTitle}>
                  <Icon name="sparkles-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.glassLabel}>{t('source.extra')}</Text>
                </View>
                <Icon name="chevron-forward" size={18} color="#FFFFFF" />
              </Pressable>
              <AmountText milli={summary.extraTotal} style={styles.glassAmount} colorNegative={false} />
              <Text style={styles.glassMeta} numberOfLines={1}>
                {t('home.extraLine', {
                  spent: formatAmount(summary.extraKharcha, currency),
                  left: formatAmount(summary.extraBaqi, currency),
                })}
              </Text>
              <Pressable onPress={addExtra} style={styles.glassButton} accessibilityRole="button">
                <Text style={styles.glassButtonText}>{t('home.addExtraShort')}</Text>
              </Pressable>
            </View>
          </View>
        </Hero>

        <Text style={styles.section}>{t('home.shortcuts')}</Text>
        <View style={styles.grid}>
          {SHORTCUTS.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => router.push(s.href)}
              style={({ pressed }) => [styles.shortcut, wide && styles.shortcutWide, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <View style={[styles.shortcutIconWrap, { backgroundColor: s.tint }]}>
                <Icon name={s.icon} size={22} color={s.color} />
              </View>
              <Text style={styles.shortcutText}>{t(s.key)}</Text>
            </Pressable>
          ))}
        </View>

        <Card title={t('home.incomeEntries')} style={styles.gapTop}>
          {funds.length === 0 ? <Text style={styles.empty}>{t('home.noIncome')}</Text> : null}
          {funds.map((f, i) => (
            <Pressable
              key={f.id}
              onPress={() => router.push({ pathname: '/fund/[id]', params: { id: String(f.id) } })}
              style={({ pressed }) => [styles.row, i === funds.length - 1 && styles.rowLast, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <View style={[styles.rowIcon, f.source === 'extra' ? styles.rowIconExtra : styles.rowIconSalary]}>
                <Icon
                  name={f.source === 'extra' ? 'sparkles-outline' : 'wallet-outline'}
                  size={19}
                  color={f.source === 'extra' ? colors.amber : colors.primary}
                />
              </View>
              <View style={styles.rowMid}>
                <Text style={styles.rowTitle}>{t(f.source === 'extra' ? 'source.extra' : 'source.salary')}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>
                  {formatDisplayDate(f.date)}
                  {f.note ? ` · ${f.note}` : ''}
                </Text>
              </View>
              <AmountText milli={f.amountMilli} style={styles.rowAmount} />
            </Pressable>
          ))}
          {funds.length > 0 ? (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>{t('home.totalIncome')}</Text>
              <AmountText milli={summary.salaryTotal + summary.extraTotal} style={styles.totalAmount} />
            </View>
          ) : null}
        </Card>

        <Button title={t('home.newMonth')} variant="secondary" onPress={() => router.push('/month/new')} />
      </ScrollView>

      <Pressable
        onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new' } })}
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
  welcomeIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  welcome: { fontSize: 24, fontWeight: '800', color: colors.text, marginBottom: spacing.sm },
  welcomeBody: { fontSize: 16, color: colors.muted, textAlign: 'center', marginBottom: spacing.xl },
  welcomeButton: { alignSelf: 'stretch', maxWidth: 420, width: '100%' },
  gapTop: { marginTop: spacing.md },
  content: { padding: spacing.lg },
  pressed: { opacity: 0.75 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm },
  glassRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  glassRowNarrow: { flexDirection: 'column' },
  glass: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    padding: spacing.md,
  },
  glassHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  glassTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  glassLabel: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  glassAmount: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginTop: spacing.xs },
  glassMeta: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  glassButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  glassButtonText: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  shortcut: {
    flexBasis: '45%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadow.card,
  },
  shortcutWide: { flexBasis: '20%' },
  shortcutIconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  shortcutText: { marginTop: spacing.sm, fontSize: 14, fontWeight: '600', color: colors.text, textAlign: 'center' },
  empty: { color: colors.muted, paddingVertical: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLast: { borderBottomWidth: 0 },
  rowIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  rowIconSalary: { backgroundColor: colors.primarySoft },
  rowIconExtra: { backgroundColor: colors.amberSoft },
  rowMid: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  rowSub: { fontSize: 13, color: colors.muted, marginTop: 1 },
  rowAmount: { fontSize: 15, fontWeight: '700', color: colors.positive, maxWidth: '40%' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  totalAmount: { fontSize: 16, fontWeight: '800', color: colors.text },
  headerIcon: { paddingHorizontal: spacing.xs },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    left: spacing.lg,
    minHeight: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.raised,
  },
  fabPressed: { opacity: 0.85 },
  fabText: { color: colors.primaryText, fontSize: 18, fontWeight: '700' },
});
