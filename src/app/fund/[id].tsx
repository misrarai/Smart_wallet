import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { AmountInput } from '../../components/AmountInput';
import { Button } from '../../components/Button';
import { DateField } from '../../components/DateField';
import { SourceToggle } from '../../components/SourceToggle';
import { addFund, deleteFund, getFund, MAX_NOTE, updateFund } from '../../db/entries';
import { getActiveMonth } from '../../db/months';
import { todayISO } from '../../domain/dates';
import { amountToInput, parseAmount } from '../../domain/money';
import type { ISODate, Month, Source } from '../../domain/types';
import { useT } from '../../i18n/I18nProvider';
import { useCurrency } from '../../state/AppSettingsProvider';
import { formStyles as styles } from '../../ui/formStyles';
import { confirmAction } from '../../ui/dialogs';
import { showError } from '../../ui/showError';
import { colors } from '../../ui/theme';

/** Paise add/edit, Salary or Extra. Route: /fund/new?source=salary|extra or /fund/<id>. */
export default function FundScreen() {
  const params = useLocalSearchParams<{ id: string; source?: string }>();
  const isNew = params.id === 'new';
  const db = useSQLiteContext();
  const t = useT();
  const currency = useCurrency();

  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState<Month | null>(null);
  const [source, setSource] = useState<Source>(params.source === 'extra' ? 'extra' : 'salary');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState<ISODate>(todayISO());
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setMonth(await getActiveMonth(db));
        if (!isNew) {
          const fund = await getFund(db, Number(params.id));
          if (!fund) {
            router.back();
            return;
          }
          setSource(fund.source);
          setAmountText(amountToInput(fund.amountMilli, currency.decimals));
          setDate(fund.date);
          setNote(fund.note ?? '');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [db, isNew, params.id, currency.decimals]);

  const title = !isNew ? t('fund.titleEdit') : source === 'extra' ? t('fund.titleNewExtra') : t('fund.titleNewSalary');

  async function save() {
    const amountMilli = parseAmount(amountText, currency.decimals);
    if (amountMilli === null || amountMilli <= 0) {
      setAmountError(true);
      return;
    }
    setBusy(true);
    try {
      const input = { source, amountMilli, date, note };
      if (isNew) await addFund(db, input);
      else await updateFund(db, Number(params.id), input);
      router.back();
    } catch (e) {
      showError(t, e);
      setBusy(false);
    }
  }

  async function confirmDelete() {
    const ok = await confirmAction({
      title: t('fund.deleteTitle'),
      message: t('fund.deleteBody'),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteFund(db, Number(params.id));
      router.back();
    } catch (e) {
      showError(t, e);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>{t('fund.source')}</Text>
        <SourceToggle value={source} onChange={setSource} />

        <Text style={styles.label}>{t('fund.amount')}</Text>
        <AmountInput
          value={amountText}
          onChangeText={(v) => {
            setAmountText(v);
            setAmountError(false);
          }}
          error={amountError}
          autoFocus={isNew}
          onSubmitEditing={save}
        />

        <Text style={styles.label}>{t('fund.date')}</Text>
        <DateField value={date} onChange={setDate} minimumDate={month?.startDate} maximumDate={todayISO()} />
        {!month ? <Text style={styles.hint}>{t('fund.firstMonthHint')}</Text> : null}

        <Text style={styles.label}>{t('fund.note')}</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('fund.notePlaceholder')}
          placeholderTextColor={colors.muted}
          style={styles.input}
          maxLength={MAX_NOTE}
        />

        <Button title={t('common.save')} onPress={save} busy={busy} style={styles.save} />
        {!isNew ? <Button title={t('common.delete')} variant="danger" onPress={confirmDelete} style={styles.delete} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
