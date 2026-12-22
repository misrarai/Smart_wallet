import { router, Stack } from 'expo-router';
import { CurrencyList } from '../../components/CurrencyList';
import type { Currency } from '../../data/currencies';
import { formatAmount } from '../../domain/money';
import { useT } from '../../i18n/I18nProvider';
import { useAppSettings } from '../../state/AppSettingsProvider';
import { confirmAction } from '../../ui/dialogs';

const EXAMPLE_MILLI = 5_000_000; // 5,000 — the example from the requirements

/** Change currency. Amounts are NOT converted, so the user is warned first. */
export default function CurrencySettingsScreen() {
  const t = useT();
  const { currency, setCurrencyCode } = useAppSettings();

  async function choose(next: Currency) {
    if (next.code === currency.code) {
      router.back();
      return;
    }
    const ok = await confirmAction({
      title: t('currency.changeTitle'),
      message: t('currency.changeBody', {
        from: formatAmount(EXAMPLE_MILLI, currency),
        to: formatAmount(EXAMPLE_MILLI, next),
      }),
      confirmText: t('currency.change'),
      cancelText: t('common.cancel'),
    });
    if (!ok) return;
    await setCurrencyCode(next.code);
    router.back();
  }

  return (
    <>
      <Stack.Screen options={{ title: t('settings.currency') }} />
      <CurrencyList selectedCode={currency.code} onSelect={choose} />
    </>
  );
}
