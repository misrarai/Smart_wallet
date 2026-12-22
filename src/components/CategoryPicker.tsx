import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MAX_CATEGORY_NAME } from '../db/categories';
import type { Category } from '../domain/types';
import { useT } from '../i18n/I18nProvider';
import { categoryLabel } from '../i18n/translate';
import { colors, radius, spacing } from '../ui/theme';
import { Button } from './Button';

interface Props {
  categories: Category[];
  selectedId: number | null;
  onSelect(id: number): void;
  /** Creates and selects a category; resolves false if it failed (the caller shows the error). */
  onAdd(name: string): Promise<boolean>;
  error?: boolean;
}

/** Tap-to-pick category chips, with an inline "+ New" field (works the same on Android and iOS). */
export function CategoryPicker({ categories, selectedId, onSelect, onAdd, error }: Props) {
  const t = useT();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      if (await onAdd(name)) {
        setName('');
        setAdding(false);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <View>
      <View style={[styles.grid, error && styles.gridError]}>
        {categories.map((c) => {
          const selected = c.id === selectedId;
          return (
            <Pressable
              key={c.id}
              onPress={() => onSelect(c.id)}
              style={[styles.chip, selected && styles.chipSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{categoryLabel(t, c)}</Text>
            </Pressable>
          );
        })}
        {!adding ? (
          <Pressable onPress={() => setAdding(true)} style={[styles.chip, styles.addChip]} accessibilityRole="button">
            <Text style={styles.addChipText}>{t('expense.newCategory')}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{t('expense.chooseCategory')}</Text> : null}

      {adding ? (
        <View style={styles.addRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('expense.newCategoryPlaceholder')}
            placeholderTextColor={colors.muted}
            style={styles.addInput}
            maxLength={MAX_CATEGORY_NAME}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <Button title={t('expense.addCategory')} onPress={submit} busy={busy} disabled={!name.trim()} style={styles.addButton} />
          <Button
            title="✕"
            variant="secondary"
            onPress={() => {
              setAdding(false);
              setName('');
            }}
            style={styles.cancelButton}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, borderRadius: radius.md },
  gridError: { borderWidth: 1, borderColor: colors.danger, padding: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 15, color: colors.text },
  chipTextSelected: { color: colors.primaryText, fontWeight: '600' },
  addChip: { borderStyle: 'dashed', borderColor: colors.primary, backgroundColor: colors.primarySoft },
  addChipText: { fontSize: 15, color: colors.primary, fontWeight: '600' },
  errorText: { color: colors.danger, marginTop: spacing.xs },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  addInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    fontSize: 16,
    color: colors.text,
  },
  addButton: { minHeight: 48 },
  cancelButton: { minHeight: 48, paddingHorizontal: spacing.md },
});
