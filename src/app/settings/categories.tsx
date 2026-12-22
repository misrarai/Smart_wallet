import { Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import {
  addCategory,
  categoryUsageCount,
  deleteCategory,
  listCategories,
  MAX_CATEGORY_NAME,
  renameCategory,
} from '../../db/categories';
import type { Category } from '../../domain/types';
import { useT } from '../../i18n/I18nProvider';
import { categoryLabel, entriesLabel } from '../../i18n/translate';
import { confirmAction, notify } from '../../ui/dialogs';
import { showError } from '../../ui/showError';
import { colors, radius, spacing } from '../../ui/theme';

type CategoryWithCount = Category & { count: number };

/** Add, rename and delete categories. Delete is blocked when a category has entries. */
export default function CategoriesScreen() {
  const db = useSQLiteContext();
  const t = useT();
  const [items, setItems] = useState<CategoryWithCount[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  const load = useCallback(async () => {
    const cats = await listCategories(db);
    const counts = await Promise.all(cats.map((c) => categoryUsageCount(db, c.id)));
    setItems(cats.map((c, i) => ({ ...c, count: counts[i] })));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function add() {
    try {
      await addCategory(db, newName);
      setNewName('');
      await load();
    } catch (e) {
      showError(t, e);
    }
  }

  async function saveRename(id: number) {
    try {
      await renameCategory(db, id, editName);
      setEditingId(null);
      await load();
    } catch (e) {
      showError(t, e);
    }
  }

  async function remove(c: CategoryWithCount) {
    const name = categoryLabel(t, c);
    if (c.count > 0) {
      notify(t('common.error'), t('error.CATEGORY_IN_USE'));
      return;
    }
    const ok = await confirmAction({
      title: t('categories.deleteTitle', { name }),
      message: t('categories.deleteBody'),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteCategory(db, c.id);
      await load();
    } catch (e) {
      showError(t, e);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: t('settings.categories') }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card title={t('categories.add')}>
          <View style={styles.addRow}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder={t('expense.newCategoryPlaceholder')}
              placeholderTextColor={colors.muted}
              style={styles.input}
              maxLength={MAX_CATEGORY_NAME}
              returnKeyType="done"
              onSubmitEditing={add}
            />
            <Button title={t('expense.addCategory')} onPress={add} disabled={!newName.trim()} />
          </View>
        </Card>

        <Card style={styles.listCard}>
          {items.map((c) =>
            editingId === c.id ? (
              <View key={c.id} style={styles.row}>
                <TextInput
                  value={editName}
                  onChangeText={setEditName}
                  style={[styles.input, styles.flex]}
                  maxLength={MAX_CATEGORY_NAME}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => saveRename(c.id)}
                />
                <Button title={t('common.save')} onPress={() => saveRename(c.id)} disabled={!editName.trim()} />
                <Button title="✕" variant="secondary" onPress={() => setEditingId(null)} />
              </View>
            ) : (
              <View key={c.id} style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.name}>{categoryLabel(t, c)}</Text>
                  <Text style={styles.meta}>
                    {entriesLabel(t, c.count)}
                    {c.code ? ` · ${t('categories.builtIn')}` : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    setEditingId(c.id);
                    setEditName(categoryLabel(t, c));
                  }}
                  style={styles.action}
                  accessibilityRole="button"
                >
                  <Text style={styles.actionText}>{t('categories.rename')}</Text>
                </Pressable>
                <Pressable onPress={() => remove(c)} style={styles.action} accessibilityRole="button">
                  <Text style={[styles.actionText, c.count > 0 ? styles.actionDisabled : styles.actionDanger]}>
                    {t('common.delete')}
                  </Text>
                </Pressable>
              </View>
            ),
          )}
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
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
  listCard: { paddingVertical: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 60,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  name: { fontSize: 16, color: colors.text, fontWeight: '500' },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  action: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  actionDanger: { color: colors.danger },
  actionDisabled: { color: colors.muted },
});
