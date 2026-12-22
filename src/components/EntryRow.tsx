import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDisplayDate } from '../domain/dates';
import type { ISODate } from '../domain/types';
import { Icon, type IconName } from '../ui/Icon';
import { colors, spacing } from '../ui/theme';
import { AmountText } from './AmountText';

interface Props {
  title: string;
  date: ISODate;
  note?: string | null;
  amountMilli: number;
  /** Shown before the amount, e.g. "−" for spending. */
  negative?: boolean;
  badge?: string;
  /** Icon shown in a round tile on the left (e.g. the category icon). */
  icon?: IconName;
  onPress?: () => void;
}

/** One line in an entry list: title/note on the left, amount on the right. */
export function EntryRow({ title, date, note, amountMilli, negative, badge, icon, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      {icon ? (
        <View style={styles.iconWrap}>
          <Icon name={icon} size={19} color={colors.primary} />
        </View>
      ) : null}
      <View style={styles.left}>
        <View style={styles.titleLine}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {badge ? <Text style={styles.badge}>{badge}</Text> : null}
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {formatDisplayDate(date)}
          {note ? ` · ${note}` : ''}
        </Text>
      </View>
      <AmountText milli={negative ? -amountMilli : amountMilli} colorNegative={false} style={styles.amount} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { opacity: 0.6 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  left: { flex: 1, marginRight: spacing.md },
  titleLine: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 16, color: colors.text, fontWeight: '500', flexShrink: 1 },
  badge: {
    marginLeft: spacing.sm,
    fontSize: 11,
    color: colors.amber,
    backgroundColor: colors.amberSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden',
  },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  amount: { fontSize: 16, fontWeight: '600', color: colors.text, maxWidth: '45%' },
});
