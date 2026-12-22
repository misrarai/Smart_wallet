import { router } from 'expo-router';
import { useMemo, type ReactElement } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import type { DayGroup } from '../domain/calc';
import { formatAmount } from '../domain/money';
import type { Category, Expense } from '../domain/types';
import { useT } from '../i18n/I18nProvider';
import { categoryLabel } from '../i18n/translate';
import { useCurrency } from '../state/AppSettingsProvider';
import { categoryIcon } from '../ui/categoryIcons';
import { dayLabel } from '../ui/dayLabel';
import { Icon } from '../ui/Icon';
import { colors, radius, shadow, spacing } from '../ui/theme';
import { AmountText } from './AmountText';

interface Props {
  /** One portion's days, from dailyLedger(). */
  days: readonly DayGroup[];
  categories: readonly Category[];
  /** Text for what was left of the portion after a day, e.g. "Salary left: Rs 900". */
  leftLabel: (amount: string) => string;
  /** Icon tint for this portion. */
  tint?: { background: string; color: string };
  header?: ReactElement;
  footer?: ReactElement;
  emptyText: string;
}

/** Kharcha one below the other, grouped by day, with what is left after each day. */
export function DayExpenseList({ days, categories, leftLabel, tint, header, footer, emptyText }: Props) {
  const t = useT();
  const currency = useCurrency();
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const sections = useMemo(
    () => days.map((d) => ({ key: d.date, date: d.date, spent: d.spentMilli, left: d.leftMilli, data: d.expenses })),
    [days],
  );
  const iconBg = tint?.background ?? colors.primarySoft;
  const iconColor = tint?.color ?? colors.primary;

  const renderItem = ({ item, index, section }: { item: Expense; index: number; section: { data: readonly Expense[] } }) => {
    const cat = categoryById.get(item.categoryId);
    const first = index === 0;
    const last = index === section.data.length - 1;
    return (
      <Pressable
        onPress={() => router.push({ pathname: '/expense/[id]', params: { id: String(item.id) } })}
        style={({ pressed }) => [styles.item, first && styles.itemFirst, last && styles.itemLast, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
          <Icon name={categoryIcon(cat)} size={19} color={iconColor} />
        </View>
        <View style={styles.itemMid}>
          <Text style={styles.itemTitle} numberOfLines={1}>
            {cat ? categoryLabel(t, cat) : '—'}
          </Text>
          {item.note ? (
            <Text style={styles.itemSub} numberOfLines={1}>
              {item.note}
            </Text>
          ) : null}
        </View>
        <AmountText milli={-item.amountMilli} style={styles.itemAmount} colorNegative={false} />
        {!last ? <View style={styles.separator} /> : null}
      </Pressable>
    );
  };

  return (
    <SectionList
      sections={sections}
      keyExtractor={(e) => String(e.id)}
      contentContainerStyle={styles.content}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
      renderSectionHeader={({ section }) => (
        <View style={styles.dayHeader}>
          <View style={styles.dayLeftSide}>
            <Text style={styles.dayTitle}>{dayLabel(t, section.date)}</Text>
            <Text style={styles.daySpent}>{t('daily.daySpent', { amount: formatAmount(section.spent, currency) })}</Text>
          </View>
          <Text style={[styles.dayLeft, section.left < 0 && styles.dayLeftNegative]}>
            {leftLabel(formatAmount(section.left, currency))}
          </Text>
        </View>
      )}
      renderItem={renderItem}
      ListFooterComponent={footer}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
  pressed: { opacity: 0.7 },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  dayLeftSide: { flexShrink: 1 },
  dayTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  daySpent: { fontSize: 12, color: colors.muted, marginTop: 2 },
  dayLeft: { fontSize: 13, fontWeight: '600', color: colors.positive },
  dayLeftNegative: { color: colors.danger },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 64,
    ...shadow.card,
  },
  itemFirst: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  itemLast: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  separator: {
    position: 'absolute',
    left: spacing.lg + 52,
    right: spacing.lg,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  itemMid: { flex: 1, minWidth: 0 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  itemSub: { fontSize: 13, color: colors.muted, marginTop: 1 },
  itemAmount: { fontSize: 15, fontWeight: '700', color: colors.danger, maxWidth: '40%', marginLeft: spacing.md },
});
