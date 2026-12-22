import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AmountInput } from '../../components/AmountInput';
import { Button } from '../../components/Button';
import { CategoryPicker } from '../../components/CategoryPicker';
import { DateField } from '../../components/DateField';
import { SourceToggle } from '../../components/SourceToggle';
import { addCategory, listCategories } from '../../db/categories';
import { addExpense, deleteExpense, getExpense, listFunds, MAX_NOTE, updateExpense } from '../../db/entries';
import { getActiveMonth } from '../../db/months';
import { todayISO } from '../../domain/dates';
import { amountToInput, parseAmount } from '../../domain/money';
import type { Category, ISODate, Month, Source } from '../../domain/types';
import { useT } from '../../i18n/I18nProvider';
import { useCurrency } from '../../state/AppSettingsProvider';
import { formStyles } from '../../ui/formStyles';
import { confirmAction } from '../../ui/dialogs';
import { showError } from '../../ui/showError';
import { colors, radius, spacing } from '../../ui/theme';

/** Kharcha add/edit. Route: /expense/new or /expense/<id>. */
export default function ExpenseScreen() {
  const params = useLocalSearchParams<{ id: string; source?: string }>();
  const isNew = params.id === 'new';
  const db = useSQLiteContext();
  const t = useT();
  const currency = useCurrency();

  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState<Month | null>(null);
  const [hasSalary, setHasSalary] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  const [source, setSource] = useState<Source>(params.source === 'extra' ? 'extra' : 'salary');
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [date, setDate] = useState<ISODate>(todayISO());
  const [note, setNote] = useState('');

  const [amountError, setAmountError] = useState(false);
  const [categoryError, setCategoryError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [m, cats] = await Promise.all([getActiveMonth(db), listCategories(db)]);
        setMonth(m);
        setCategories(cats);
        const salaryExists = m ? (await listFunds(db, m.id)).some((f) => f.source === 'salary') : false;
        setHasSalary(salaryExists);
        // New entry with no salary yet: start on Extra, since salary kharcha isn't allowed.
        if (isNew && !params.source && !salaryExists) setSource('extra');
        if (!isNew) {
          const e = await getExpense(db, Number(params.id));
          if (!e) {
            router.back();
            return;
          }
          setSource(e.source);
          setAmountText(amountToInput(e.amountMilli, currency.decimals));
          setCategoryId(e.categoryId);
          setDate(e.date);
          setNote(e.note ?? '');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [db, isNew, params.id, params.source, currency.decimals]);

  const salaryBlocked = source === 'salary' && !hasSalary;
  const title = isNew ? t('expense.titleNew') : t('expense.titleEdit');

  async function handleAddCategory(name: string): Promise<boolean> {
    try {
      const created = await addCategory(db, name);
      setCategories(await listCategories(db));
      setCategoryId(created.id);
      setCategoryError(false);
      return true;
    } catch (e) {
      showError(t, e);
      return false;
    }
  }

  async function save() {
    const amountMilli = parseAmount(amountText, currency.decimals);
    const badAmount = amountMilli === null || amountMilli <= 0;
    setAmountError(badAmount);
    setCategoryError(categoryId === null);
    if (badAmount || categoryId === null) return;

    setBusy(true);
    try {
      const input = { source, categoryId, amountMilli: amountMilli!, date, note };
      if (isNew) await addExpense(db, input);
      else await updateExpense(db, Number(params.id), input);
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
      await deleteExpense(db, Number(params.id));
      router.back();
    } catch (e) {
      showError(t, e);
    }
  }

  if (loading) {
    return (
      <View style={formStyles.center}>
        <Stack.Screen options={{ title }} />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={formStyles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title }} />
      <ScrollView contentContainerStyle={formStyles.content} keyboardShouldPersistTaps="handled">
        <Text style={[formStyles.label, styles.firstLabel]}>{t('expense.source')}</Text>
        <SourceToggle value={source} onChange={setSource} />
        {salaryBlocked ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {t('error.SALARY_REQUIRED')} {t('expense.orUseExtra')}
            </Text>
          </View>
        ) : null}

        <Text style={formStyles.label}>{t('fund.amount')}</Text>
        <AmountInput
          value={amountText}
          onChangeText={(v) => {
            setAmountText(v);
            setAmountError(false);
          }}
          error={amountError}
          autoFocus={isNew && !salaryBlocked}
        />

        <Text style={formStyles.label}>{t('expense.category')}</Text>
        <CategoryPicker
          categories={categories}
          selectedId={categoryId}
          onSelect={(id) => {
            setCategoryId(id);
            setCategoryError(false);
          }}
          onAdd={handleAddCategory}
          error={categoryError}
        />

        <Text style={formStyles.label}>{t('fund.date')}</Text>
        <DateField value={date} onChange={setDate} minimumDate={month?.startDate} maximumDate={todayISO()} />

        <Text style={formStyles.label}>{t('fund.note')}</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder={t('expense.notePlaceholder')}
          placeholderTextColor={colors.muted}
          style={formStyles.input}
          maxLength={MAX_NOTE}
        />

        <Button title={t('common.save')} onPress={save} busy={busy} disabled={salaryBlocked} style={formStyles.save} />
        {!isNew ? (
          <Button title={t('common.delete')} variant="danger" onPress={confirmDelete} style={formStyles.delete} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  firstLabel: { marginTop: 0 },
  banner: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  bannerText: { color: colors.danger, fontWeight: '500' },
});
