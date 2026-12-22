import { Text, type StyleProp, type TextStyle } from 'react-native';
import { formatAmount } from '../domain/money';
import { useCurrency } from '../state/AppSettingsProvider';
import { colors } from '../ui/theme';

interface Props {
  milli: number;
  style?: StyleProp<TextStyle>;
  /** Show negative amounts in red (default true). */
  colorNegative?: boolean;
}

/** Every amount in the app goes through here, so the chosen currency symbol is always shown. */
export function AmountText({ milli, style, colorNegative = true }: Props) {
  const currency = useCurrency();
  const negative = colorNegative && milli < 0;
  return (
    <Text style={[style, negative && { color: colors.danger }]} numberOfLines={1} adjustsFontSizeToFit>
      {formatAmount(milli, currency)}
    </Text>
  );
}
