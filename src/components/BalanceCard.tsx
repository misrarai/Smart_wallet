import { StyleSheet, Text, View } from 'react-native';
import type { MonthSummary } from '../domain/calc';
import { formatAmount } from '../domain/money';
import { useT } from '../i18n/I18nProvider';
import { useCurrency } from '../state/AppSettingsProvider';
import { gradients, radius, spacing } from '../ui/theme';
import { AmountText } from './AmountText';
import { Hero, heroText } from './Hero';

interface PortionCardProps {
  label: string;
  leftMilli: number;
  addedMilli: number;
  spentMilli: number;
  addedLabel: string;
  spentLabel: string;
  /** Shown when the portion is in the minus; gets the overspent amount. */
  overspentLabel: (amount: string) => string;
  percentLabel: (percent: number) => string;
  colors?: readonly [string, string, ...string[]];
}

/**
 * What is left of one portion (salary or Extra) on a gradient card, with what
 * was added and what has been spent from it. Goes down with every kharcha.
 */
export function PortionCard(p: PortionCardProps) {
  const currency = useCurrency();
  const percent = p.addedMilli > 0 ? Math.round((p.spentMilli / p.addedMilli) * 100) : null;
  const negative = p.leftMilli < 0;

  return (
    <Hero colors={p.colors}>
      <Text style={heroText.label}>{p.label}</Text>
      <AmountText milli={p.leftMilli} style={heroText.big} colorNegative={false} />
      {negative ? <Text style={styles.overBadge}>{p.overspentLabel(formatAmount(-p.leftMilli, currency))}</Text> : null}

      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={heroText.small}>{p.addedLabel}</Text>
          <AmountText milli={p.addedMilli} style={heroText.value} colorNegative={false} />
        </View>
        <View style={styles.divider} />
        <View style={styles.col}>
          <Text style={heroText.small}>{p.spentLabel}</Text>
          <AmountText milli={p.spentMilli} style={heroText.value} colorNegative={false} />
        </View>
      </View>

      {percent !== null ? (
        <>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(percent, 100)}%` }, negative && styles.fillOver]} />
          </View>
          <Text style={[heroText.small, styles.percent]}>{p.percentLabel(percent)}</Text>
        </>
      ) : null}
    </Hero>
  );
}

/** Salary left this month (Bachat). */
export function BalanceCard({ summary }: { summary: MonthSummary }) {
  const t = useT();
  return (
    <PortionCard
      label={t('home.remaining')}
      leftMilli={summary.bachat}
      addedMilli={summary.salaryTotal}
      spentMilli={summary.salaryKharcha}
      addedLabel={t('home.salary')}
      spentLabel={t('home.minusKharcha')}
      overspentLabel={(amount) => t('report.overspent', { amount })}
      percentLabel={(percent) => t('report.ofSalary', { percent })}
    />
  );
}

/** Extra money left this month (Extra baqi). */
export function ExtraBalanceCard({ summary }: { summary: MonthSummary }) {
  const t = useT();
  return (
    <PortionCard
      label={t('extra.left')}
      leftMilli={summary.extraBaqi}
      addedMilli={summary.extraTotal}
      spentMilli={summary.extraKharcha}
      addedLabel={t('extra.added')}
      spentLabel={t('extra.spentTotal')}
      overspentLabel={(amount) => t('extra.overspent', { amount })}
      percentLabel={(percent) => t('extra.ofExtra', { percent })}
      colors={gradients.extra}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg },
  col: { flex: 1, minWidth: 0 },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.25)', marginHorizontal: spacing.md },
  track: { height: 6, borderRadius: radius.sm, backgroundColor: 'rgba(255,255,255,0.25)', marginTop: spacing.lg, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.sm, backgroundColor: '#FFFFFF' },
  fillOver: { backgroundColor: '#FCA5A5' },
  percent: { marginTop: spacing.xs },
  overBadge: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    backgroundColor: 'rgba(220,38,38,0.85)',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
});
