import { StyleSheet, Text, View } from 'react-native';
import { useT } from '../i18n/I18nProvider';
import { colors, spacing } from '../ui/theme';
import { AmountText } from './AmountText';

interface Props {
  addedMilli: number;
  spentMilli: number;
  remainingMilli: number;
  large?: boolean;
}

/** Dale gaye / Kharch hue / Baqi in one row; Baqi turns red when negative. */
export function ExtraSummary({ addedMilli, spentMilli, remainingMilli, large }: Props) {
  const t = useT();
  return (
    <View style={styles.row}>
      <View style={styles.col}>
        <Text style={styles.label}>{t('extra.added')}</Text>
        <AmountText milli={addedMilli} style={[styles.value, large && styles.large]} />
      </View>
      <View style={styles.col}>
        <Text style={styles.label}>{t('extra.spent')}</Text>
        <AmountText milli={spentMilli} style={[styles.value, large && styles.large]} />
      </View>
      <View style={styles.col}>
        <Text style={styles.label}>{t('extra.remaining')}</Text>
        <AmountText milli={remainingMilli} style={[styles.value, styles.remaining, large && styles.large]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  label: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  value: { fontSize: 16, fontWeight: '600', color: colors.text, marginTop: 2 },
  remaining: { color: colors.positive },
  large: { fontSize: 18 },
});
