import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useT } from '../i18n/I18nProvider';
import { useCurrency } from '../state/AppSettingsProvider';
import { colors, radius, spacing } from '../ui/theme';

interface Props {
  value: string;
  onChangeText(value: string): void;
  error?: boolean;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
}

/** Big amount field with the currency symbol; keypad allows decimals only if the currency has them. */
export function AmountInput({ value, onChangeText, error, autoFocus, onSubmitEditing }: Props) {
  const t = useT();
  const currency = useCurrency();
  return (
    <>
      <View style={[styles.box, error && styles.boxError]}>
        <Text style={styles.symbol}>{currency.symbol}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={currency.decimals > 0 ? 'decimal-pad' : 'number-pad'}
          placeholder="0"
          placeholderTextColor={colors.muted}
          style={styles.input}
          autoFocus={autoFocus}
          maxLength={18}
          returnKeyType="done"
          onSubmitEditing={onSubmitEditing}
          accessibilityLabel={t('fund.amount')}
        />
      </View>
      {error ? <Text style={styles.errorText}>{t('error.INVALID_AMOUNT')}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  boxError: { borderColor: colors.danger },
  symbol: { fontSize: 22, fontWeight: '600', color: colors.muted, marginRight: spacing.sm },
  // minWidth 0: lets the field shrink inside the row (browser inputs have an intrinsic min width).
  input: { flex: 1, minWidth: 0, fontSize: 28, fontWeight: '700', color: colors.text, paddingVertical: spacing.md },
  errorText: { color: colors.danger, marginTop: spacing.xs },
});
