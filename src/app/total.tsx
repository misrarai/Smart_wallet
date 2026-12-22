import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AmountText } from '../components/AmountText';
import { Card } from '../components/Card';
import { DateField } from '../components/DateField';
import { Hero, heroText } from '../components/Hero';
import { EntryRow } from '../components/EntryRow';
import { rangeTotal } from '../domain/calc';
import { addDays, formatDisplayDate, todayISO } from '../domain/dates';
import type { ISODate } from '../domain/types';
import type { TranslationKey } from '../i18n/en';
import { useT } from '../i18n/I18nProvider';
import { categoryLabel, entriesLabel } from '../i18n/translate';
import { categoryIcon } from '../ui/categoryIcons';
import { useActiveMonth } from '../state/useActiveMonth';
import { colors, spacing } from '../ui/theme';

type Preset = 'today' | 'week' | 'month' | 'custom';
const PRESETS: readonly { value: Preset; key: TranslationKey }[] = [
  { value: 'today', key: 'total.today' },
  { value: 'week', key: 'total.week' },
  { value: 'month', key: 'total.month' },
  { value: 'custom', key: 'total.custom' },
];

/** Total kharcha for any dates of this month, e.g. "how much did I spend in these 5 days?". */
export default function TotalScreen() {
  const t = useT();
  const { loading, month, expenses, categories } = useActiveMonth();
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const today = todayISO();

  const [preset, setPreset] = useState<Preset>('month');
  const [customFrom, setCustomFrom] = useState<ISODate>(addDays(today, -4));
  const [customTo, setCustomTo] = useState<ISODate>(today);

  const monthStart = month?.startDate ?? today;
  const clamp = (d: ISODate) => (d < monthStart ? monthStart : d > today ? today : d);
  const [from, to] =
    preset === 'today'
      ? [today, today]
      : preset === 'week'
        ? [clamp(addDays(today, -6)), today]
        : preset === 'month'
          ? [monthStart, today]
          : [clamp(customFrom), clamp(customTo)];

  const result = useMemo(() => rangeTotal(expenses, from, to), [expenses, from, to]);

  const byCategory = useMemo(() => {
    const map = new Map<number, { total: number; count: number }>();
    for (const e of result.expenses) {
      const row = map.get(e.categoryId) ?? { total: 0, count: 0 };
      row.total += e.amountMilli;
      row.count += 1;
      map.set(e.categoryId, row);
    }
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [result.expenses]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('total.title') }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!month) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('total.title') }} />
        <Text style={styles.empty}>{t('error.NO_ACTIVE_MONTH')}</Text>
      </View>
    );
  }

  const perDay = result.days > 0 ? Math.round(result.totalMilli / result.days) : 0;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('total.title') }} />

      <View style={styles.chips}>
        {PRESETS.map((p) => {
          const selected = p.value === preset;
          return (
            <Pressable
              key={p.value}
              onPress={() => setPreset(p.value)}
              style={[styles.chip, selected && styles.chipSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t(p.key)}</Text>
            </Pressable>
          );
        })}
      </View>

      {preset === 'custom' ? (
        <View style={styles.dates}>
          <View style={styles.dateCol}>
            <Text style={styles.dateLabel}>{t('total.from')}</Text>
            <DateField value={clamp(customFrom)} onChange={setCustomFrom} minimumDate={monthStart} maximumDate={today} />
          </View>
          <View style={styles.dateCol}>
            <Text style={styles.dateLabel}>{t('total.to')}</Text>
            <DateField value={clamp(customTo)} onChange={setCustomTo} minimumDate={monthStart} maximumDate={today} />
          </View>
        </View>
      ) : null}

      <Hero>
        <Text style={heroText.small}>
          {t('total.range', { from: formatDisplayDate(result.from), to: formatDisplayDate(result.to), days: result.days })}
        </Text>
        <Text style={[heroText.label, styles.heroLabel]}>{t('total.amount')}</Text>
        <AmountText milli={result.totalMilli} style={heroText.big} colorNegative={false} />
        <View style={styles.stats}>
          <Stat label={t('total.fromSalary')} milli={result.salaryMilli} />
          <Stat label={t('total.fromExtra')} milli={result.extraMilli} />
          <Stat label={t('total.perDay')} milli={perDay} />
        </View>
        <Text style={[heroText.small, styles.count]}>{entriesLabel(t, result.count)}</Text>
      </Hero>

      {result.count === 0 ? (
        <Text style={styles.empty}>{t('total.none')}</Text>
      ) : (
        <>
          <Card title={t('total.byCategory')}>
            {byCategory.map(([id, row]) => {
              const cat = categoryById.get(id);
              return (
                <View key={id} style={styles.catRow}>
                  <Text style={styles.catName} numberOfLines={1}>
                    {cat ? categoryLabel(t, cat) : '—'}
                    <Text style={styles.catCount}>{`  ${entriesLabel(t, row.count)}`}</Text>
                  </Text>
                  <AmountText milli={row.total} style={styles.catAmount} colorNegative={false} />
                </View>
              );
            })}
          </Card>

          <Card title={t('total.entries')}>
            {result.expenses.map((e) => {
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
                  onPress={() => router.push({ pathname: '/expense/[id]', params: { id: String(e.id) } })}
                />
              );
            })}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

function Stat({ label, milli }: { label: string; milli: number }) {
  return (
    <View style={styles.stat}>
      <Text style={heroText.small}>{label}</Text>
      <AmountText milli={milli} style={heroText.value} colorNegative={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  heroLabel: { marginTop: spacing.sm },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextSelected: { color: colors.primaryText },
  dates: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  dateCol: { flex: 1, minWidth: 0 },
  dateLabel: { fontSize: 13, fontWeight: '600', color: colors.muted, marginBottom: spacing.xs },
  stats: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  stat: { flex: 1, minWidth: 0 },
  count: { marginTop: spacing.md },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  catName: { fontSize: 15, fontWeight: '500', color: colors.text, flexShrink: 1 },
  catCount: { fontSize: 12, color: colors.muted, fontWeight: '400' },
  catAmount: { fontSize: 15, fontWeight: '600', color: colors.text, maxWidth: '45%' },
});
