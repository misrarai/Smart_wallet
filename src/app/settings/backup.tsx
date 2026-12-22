import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { pickBackupText, saveBackupFile } from '../../backup/fileIO';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { backupFileName, backupStats, createBackup, parseBackup, restoreBackup } from '../../db/backup';
import { formatDisplayDate, toISODate } from '../../domain/dates';
import { useT } from '../../i18n/I18nProvider';
import { useAppSettings } from '../../state/AppSettingsProvider';
import { confirmAction, notify } from '../../ui/dialogs';
import { showError } from '../../ui/showError';
import { colors, spacing } from '../../ui/theme';

/** Backup all data to one JSON file, or restore everything from one. */
export default function BackupScreen() {
  const db = useSQLiteContext();
  const t = useT();
  const { reload } = useAppSettings();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  async function exportBackup() {
    setBusy('export');
    try {
      const now = new Date();
      const backup = await createBackup(db, now);
      const fileName = backupFileName(now);
      await saveBackupFile(fileName, JSON.stringify(backup, null, 1), t('backup.shareTitle'));
      notify(t('backup.done'), t('backup.doneBody', { file: fileName }));
    } catch (e) {
      showError(t, e);
    } finally {
      setBusy(null);
    }
  }

  async function importBackup() {
    setBusy('import');
    try {
      const text = await pickBackupText();
      if (text === null) return;
      const backup = parseBackup(text); // throws INVALID_BACKUP before anything changes
      const stats = backupStats(backup);
      const exported = new Date(backup.exportedAt);
      const ok = await confirmAction({
        title: t('backup.confirmTitle'),
        message: t('backup.confirmBody', {
          date: Number.isNaN(exported.getTime()) ? '?' : formatDisplayDate(toISODate(exported)),
          months: stats.months,
          entries: stats.entries,
        }),
        confirmText: t('backup.restore'),
        cancelText: t('common.cancel'),
        destructive: true,
      });
      if (!ok) return;
      await restoreBackup(db, backup);
      await reload(); // currency / language may have changed
      notify(t('backup.restored'), '');
      router.dismissAll();
    } catch (e) {
      showError(t, e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('settings.backup') }} />
      <Card>
        <Text style={styles.info}>{t('backup.info')}</Text>
        <Button
          title={t('backup.export')}
          onPress={exportBackup}
          busy={busy === 'export'}
          disabled={busy !== null}
          style={styles.button}
        />
        <Button
          title={t('backup.import')}
          variant="secondary"
          onPress={importBackup}
          busy={busy === 'import'}
          disabled={busy !== null}
          style={styles.button}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  info: { color: colors.text, lineHeight: 21 },
  button: { marginTop: spacing.lg },
});
