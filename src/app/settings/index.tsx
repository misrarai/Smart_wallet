import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { LanguageToggle } from '../../components/LanguageToggle';
import { useT } from '../../i18n/I18nProvider';
import { useAppSettings } from '../../state/AppSettingsProvider';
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

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('settings.title') }} />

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

      <Text style={styles.version}>{t('settings.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  listCard: { paddingVertical: 0 },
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
  version: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: spacing.lg },
});
