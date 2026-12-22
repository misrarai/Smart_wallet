import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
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

/**
 * Amount field: currency button (opens the currency picker), symbol, number.
 * The keypad allows decimals only if the currency has them. While typing, the
 * box border turns blue instead of the browser's black focus outline.
 */
export function AmountInput({ value, onChangeText, error, autoFocus, onSubmitEditing }: Props) {
  const t = useT();
  const currency = useCurrency();
  const [focused, setFocused] = useState(false);

  return (
    <>
      <View style={[styles.box, focused && styles.boxFocused, error && styles.boxError]}>
        <Pressable
          onPress={() => router.push('/settings/currency')}
          style={({ pressed }) => [styles.currency, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('currency.changeShort')}
          hitSlop={6}
        >
          <Text style={styles.currencyText}>{currency.code}</Text>
          <Text style={styles.caret}>▾</Text>
        </Pressable>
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
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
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
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
  },
  boxFocused: { borderColor: colors.primary },
  boxError: { borderColor: colors.danger },
  currency: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    marginRight: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  currencyText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  caret: { fontSize: 11, color: colors.primary, marginLeft: 3 },
  symbol: { fontSize: 16, fontWeight: '500', color: colors.muted, marginRight: spacing.xs },
  // minWidth 0: lets the field shrink inside the row (browser inputs have an intrinsic min width).
  input: { flex: 1, minWidth: 0, minHeight: 48, fontSize: 17, fontWeight: '500', color: colors.text },
  errorText: { color: colors.danger, marginTop: spacing.xs },
});
