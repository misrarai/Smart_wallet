import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { CurrencyList } from '../components/CurrencyList';
import { LanguageToggle } from '../components/LanguageToggle';
import { useT } from '../i18n/I18nProvider';
import { useAppSettings } from '../state/AppSettingsProvider';
import { colors, spacing } from '../ui/theme';

/** First launch: pick language and currency (PKR preselected). */
export default function OnboardingScreen() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { settings, setCurrencyCode, setOnboarded } = useAppSettings();
  const [code, setCode] = useState(settings.currencyCode);
  const [busy, setBusy] = useState(false);

  async function finish() {
    setBusy(true);
    await setCurrencyCode(code);
    await setOnboarded();
    router.replace('/');
  }

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: t('app.title'), headerBackVisible: false, gestureEnabled: false }} />
      <CurrencyList
        selectedCode={code}
        onSelect={(c) => setCode(c.code)}
        header={
          <View>
            <Text style={styles.title}>{t('onboarding.title')}</Text>
            <Text style={styles.label}>{t('settings.language')}</Text>
            <LanguageToggle />
            <Text style={styles.label}>{t('settings.currency')}</Text>
            <Text style={styles.subtitle}>{t('onboarding.subtitle')}</Text>
          </View>
        }
      />
      <View style={[styles.footer, { paddingBottom: spacing.lg + insets.bottom }]}>
        <Button title={`${t('onboarding.continue')} (${code})`} onPress={finish} busy={busy} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  label: { fontSize: 14, fontWeight: '600', color: colors.muted, marginTop: spacing.lg, marginBottom: spacing.sm },
  subtitle: { color: colors.muted, marginBottom: spacing.md },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
