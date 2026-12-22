import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { Card } from '../../components/Card';
import { LanguageToggle } from '../../components/LanguageToggle';
import { resetAllData } from '../../db/reset';
import { useT } from '../../i18n/I18nProvider';
import { useAppSettings } from '../../state/AppSettingsProvider';
import { confirmAction, notify } from '../../ui/dialogs';
import { Icon } from '../../ui/Icon';
import { showError } from '../../ui/showError';
import { colors, spacing } from '../../ui/theme';

function Row({ label, value, onPress, last }: { label: string; value?: string; onPress(): void; last?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, last && styles.lastRow, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        <Text style={styles.chevron}>›</Text>
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const t = useT();
  const { currency } = useAppSettings();
  const db = useSQLiteContext();
  const { name, lock } = useAuth();

  async function deleteAllData() {
    const ok = await confirmAction({
      title: t('settings.deleteAllTitle'),
      message: t('settings.deleteAllMessage'),
      confirmText: t('settings.deleteAllConfirm'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await resetAllData(db, { keepSetup: true });
      notify(t('settings.deleteAllTitle'), t('settings.deleteAllDone'));
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
    } catch (e) {
      showError(t, e);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('settings.title') }} />

      <Card title={t('auth.account')} style={styles.listCardTitled}>
        <View style={styles.accountRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
          </View>
          <View style={styles.accountText}>
            <Text style={styles.accountName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.accountHint}>{t('auth.localAccount')}</Text>
          </View>
        </View>
        <Row label={t('auth.changePin')} onPress={() => router.push('/settings/pin')} />
        <Row label={t('auth.lockNow')} onPress={lock} last />
      </Card>

      <Card title={t('settings.language')}>
        <LanguageToggle />
      </Card>

      <Card style={styles.listCard}>
        <Row
          label={t('settings.currency')}
          value={`${currency.code} (${currency.symbol})`}
          onPress={() => router.push('/settings/currency')}
        />
        <Row label={t('settings.categories')} onPress={() => router.push('/settings/categories')} />
        <Row label={t('settings.backup')} onPress={() => router.push('/settings/backup')} last />
      </Card>

      <Card title={t('settings.dataTitle')}>
        <Text style={styles.dangerHint}>{t('settings.deleteAllHint')}</Text>
        <Pressable
          onPress={deleteAllData}
          style={({ pressed }) => [styles.dangerButton, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Icon name="trash-outline" size={18} color={colors.danger} />
          <Text style={styles.dangerText}>{t('settings.deleteAll')}</Text>
        </Pressable>
      </Card>

      <Text style={styles.version}>{t('settings.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  listCard: { paddingVertical: 0 },
  listCardTitled: { paddingBottom: 0 },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: { fontSize: 18, fontWeight: '800', color: colors.primary },
  accountText: { flex: 1, minWidth: 0 },
  accountName: { fontSize: 16, fontWeight: '700', color: colors.text },
  accountHint: { fontSize: 13, color: colors.muted, marginTop: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  lastRow: { borderBottomWidth: 0 },
  pressed: { opacity: 0.6 },
  rowLabel: { fontSize: 16, color: colors.text },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowValue: { fontSize: 15, color: colors.muted },
  chevron: { fontSize: 22, color: colors.muted },
  dangerHint: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 46,
    marginTop: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: colors.dangerSoft,
  },
  dangerText: { color: colors.danger, fontSize: 15, fontWeight: '700' },
  version: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: spacing.lg },
});
