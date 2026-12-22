import { Redirect, router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AmountInput } from '../../components/AmountInput';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { DateField } from '../../components/DateField';
import { MAX_NOTE, startNewMonth } from '../../db/entries';
import { todayISO } from '../../domain/dates';
import { parseAmount } from '../../domain/money';
import type { ISODate } from '../../domain/types';
import { useT } from '../../i18n/I18nProvider';
import { useCurrency } from '../../state/AppSettingsProvider';
import { useActiveMonth } from '../../state/useActiveMonth';
import { confirmAction } from '../../ui/dialogs';
import { formStyles } from '../../ui/formStyles';
import { showError } from '../../ui/showError';
import { colors, radius, spacing } from '../../ui/theme';

/** "Naya month shuru karein": close the current month and start the next one with its salary. */
export default function NewMonthScreen() {
  const db = useSQLiteContext();
  const t = useT();
  const currency = useCurrency();
  const { loading, month, summary } = useActiveMonth();

  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState<ISODate>(todayISO());
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState(false);
  const [busy, setBusy] = useState(false);

  const title = t('newMonth.title');

  if (loading) {
    return (
      <View style={formStyles.center}>
        <Stack.Screen options={{ title }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!month) {
    // Nothing to close: the first salary starts the first month.
    return <Redirect href={{ pathname: '/fund/[id]', params: { id: 'new', source: 'salary' } }} />;
  }

  async function start() {
    if (!month) return;
    const amountMilli = parseAmount(amountText, currency.decimals);
    if (amountMilli === null || amountMilli <= 0) {
      setAmountError(true);
      return;
    }
    const ok = await confirmAction({
      title: t('newMonth.confirmTitle', { name: month.name }),
      message: t('newMonth.confirmBody'),
      confirmText: t('newMonth.start'),
      cancelText: t('common.cancel'),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await startNewMonth(db, { amountMilli, date, note });
      router.back();
    } catch (e) {
      showError(t, e);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={formStyles.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={styles.closingLabel}>{t('newMonth.closing', { name: month.name })}</Text>
          <AmountText milli={summary.bachat} style={styles.closing} />
          <Text style={styles.explain}>{t('newMonth.explain', { name: month.name })}</Text>
        </Card>
        <View style={styles.hintBox}>
          <Text style={styles.hintText}>{t('newMonth.lateHint')}</Text>
        </View>

        <Text style={formStyles.label}>{t('newMonth.salary')}</Text>
        <AmountInput
          value={amountText}
          onChangeText={(v) => {
            setAmountText(v);
            setAmountError(false);
          }}
          error={amountError}
          onSubmitEditing={start}
        />

        <Text style={formStyles.label}>{t('fund.date')}</Text>
        <DateField value={date} onChange={setDate} minimumDate={month.startDate} maximumDate={todayISO()} />
        <Text style={formStyles.hint}>{t('fund.firstMonthHint')}</Text>

        <Text style={formStyles.label}>{t('fund.note')}</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('newMonth.notePlaceholder')}
          placeholderTextColor={colors.muted}
          style={formStyles.input}
          maxLength={MAX_NOTE}
        />

        <Button title={t('newMonth.start')} onPress={start} busy={busy} style={formStyles.save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  closingLabel: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  closing: { fontSize: 28, fontWeight: '700', color: colors.positive, marginTop: spacing.xs },
  explain: { color: colors.text, marginTop: spacing.md, lineHeight: 20 },
  hintBox: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  hintText: { color: colors.primary, lineHeight: 20 },
});
