import { LinearGradient } from 'expo-linear-gradient';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cleanName, NAME_MAX_LENGTH } from '../../auth/account';
import { useAuth } from '../../auth/AuthProvider';
import { resetAllData } from '../../db/reset';
import { useT } from '../../i18n/I18nProvider';
import { useAppSettings } from '../../state/AppSettingsProvider';
import { confirmAction } from '../../ui/dialogs';
import { formStyles } from '../../ui/formStyles';
import { Icon } from '../../ui/Icon';
import { showError } from '../../ui/showError';
import { colors, gradients, radius, shadow, spacing } from '../../ui/theme';
import { Button } from '../Button';
import { LanguageToggle } from '../LanguageToggle';
import { PinPad } from '../PinPad';

/**
 * Register (first launch) or Login (every launch after that), drawn over the
 * whole app until it is unlocked. The app stays mounted underneath (hidden from
 * screen readers), so after unlocking you are back where you were.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const locked = status !== 'unlocked';
  return (
    <View style={styles.flex}>
      <View style={styles.flex} aria-hidden={locked} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {locked ? (
        <View style={styles.overlay}>
          {status === 'loading' ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
          ) : status === 'noAccount' ? (
            <RegisterScreen />
          ) : (
            <LoginScreen />
          )}
        </View>
      ) : null}
    </View>
  );
}

/** Blue gradient page with the logo and a white card in the middle. */
function AuthLayout({ children }: { children: ReactNode }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={gradients.sidebar} style={styles.page}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand}>
            <LinearGradient colors={['#60A5FA', '#2563EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.logo}>
              <Icon name="wallet" size={28} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.brandTitle}>{t('app.title')}</Text>
            <Text style={styles.brandTagline}>{t('nav.tagline')}</Text>
          </View>
          <View style={styles.card}>{children}</View>
          <View style={styles.privacy}>
            <Icon name="lock-closed-outline" size={13} color="rgba(255,255,255,0.65)" />
            <Text style={styles.privacyText}>{t('auth.offlineNote')}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

type RegisterStep = { step: 'name' } | { step: 'pin' } | { step: 'confirm'; pin: string };

function RegisterScreen() {
  const t = useT();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [state, setState] = useState<RegisterStep>({ step: 'name' });
  const [error, setError] = useState<string | null>(null);
  const [nameFocused, setNameFocused] = useState(false);
  const validName = cleanName(name).length > 0;

  const onPin = useCallback(
    async (pin: string) => {
      if (state.step === 'pin') {
        setError(null);
        setState({ step: 'confirm', pin });
        return;
      }
      if (state.step !== 'confirm') return;
      if (pin !== state.pin) {
        setError(t('auth.pinMismatch'));
        setState({ step: 'pin' });
        return;
      }
      try {
        await register(name, pin);
      } catch (e) {
        showError(t, e);
      }
    },
    [state, name, register, t],
  );

  if (state.step === 'name') {
    return (
      <AuthLayout>
        <Text style={styles.title}>{t('auth.registerTitle')}</Text>
        <Text style={styles.subtitle}>{t('auth.registerSubtitle')}</Text>

        <Text style={formStyles.label}>{t('settings.language')}</Text>
        <LanguageToggle />

        <Text style={formStyles.label}>{t('auth.name')}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t('auth.namePlaceholder')}
          placeholderTextColor={colors.muted}
          maxLength={NAME_MAX_LENGTH}
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          onFocus={() => setNameFocused(true)}
          onBlur={() => setNameFocused(false)}
          onSubmitEditing={() => validName && setState({ step: 'pin' })}
          style={[formStyles.input, nameFocused && styles.inputFocused]}
          accessibilityLabel={t('auth.name')}
        />
        <Button title={t('auth.next')} onPress={() => setState({ step: 'pin' })} disabled={!validName} style={styles.primary} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <BackLink
        onPress={() => {
          setError(null);
          setState({ step: 'name' });
        }}
      />
      <Text style={[styles.title, styles.centerText]}>{state.step === 'pin' ? t('auth.setPin') : t('auth.confirmPin')}</Text>
      <Text style={[styles.subtitle, styles.centerText]}>
        {state.step === 'pin' ? t('auth.setPinHint') : t('auth.confirmPinHint')}
      </Text>
      <PinPad key={state.step} onComplete={onPin} error={error} />
    </AuthLayout>
  );
}

function LoginScreen() {
  const t = useT();
  const db = useSQLiteContext();
  const { reload } = useAppSettings();
  const { name, login, lockedUntil, removeAccount } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const waiting = lockedUntil !== null && now < lockedUntil;

  // Count down while login is blocked after too many wrong PINs.
  useEffect(() => {
    if (lockedUntil === null) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const onPin = useCallback(
    async (pin: string) => {
      const result = await login(pin);
      if (result.ok) return;
      setNow(Date.now());
      setError(result.lockedUntil ? null : t('auth.wrongPin', { count: result.attemptsLeft }));
    },
    [login, t],
  );

  async function forgot() {
    const ok = await confirmAction({
      title: t('auth.forgotTitle'),
      message: t('auth.forgotMessage'),
      confirmText: t('auth.forgotConfirm'),
      cancelText: t('common.cancel'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await resetAllData(db);
      await reload();
      await removeAccount();
    } catch (e) {
      showError(t, e);
    }
  }

  const seconds = waiting && lockedUntil ? Math.ceil((lockedUntil - now) / 1000) : 0;

  return (
    <AuthLayout>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
      </View>
      <Text style={[styles.title, styles.centerText]}>{t('auth.welcomeBack', { name })}</Text>
      <Text style={[styles.subtitle, styles.centerText]}>{t('auth.enterPin')}</Text>
      <PinPad onComplete={onPin} error={waiting ? t('auth.tooMany', { seconds }) : error} disabled={waiting} />
      <Pressable onPress={forgot} style={styles.forgot} accessibilityRole="button" hitSlop={8}>
        <Text style={styles.forgotText}>{t('auth.forgot')}</Text>
      </Pressable>
    </AuthLayout>
  );
}

function BackLink({ onPress }: { onPress(): void }) {
  const t = useT();
  return (
    <Pressable onPress={onPress} style={styles.back} accessibilityRole="button" hitSlop={8}>
      <Icon name="chevron-back" size={18} color={colors.primary} />
      <Text style={styles.backText}>{t('auth.back')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: gradients.sidebar[0] },
  page: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  brand: { alignItems: 'center', marginBottom: spacing.xl },
  logo: { width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center', ...shadow.raised },
  brandTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', marginTop: spacing.md },
  brandTagline: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginTop: 2 },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.xl,
    boxShadow: '0 20px 50px rgba(2, 6, 23, 0.35)',
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: spacing.xs, lineHeight: 20 },
  centerText: { textAlign: 'center' },
  inputFocused: { borderColor: colors.primary, borderWidth: 1.5 },
  primary: { marginTop: spacing.xl },
  avatar: {
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: colors.primary },
  forgot: { alignSelf: 'center', marginTop: spacing.lg },
  forgotText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: spacing.sm, gap: 2 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.lg, maxWidth: 400 },
  privacyText: { color: 'rgba(255,255,255,0.65)', fontSize: 12, textAlign: 'center', flexShrink: 1 },
});
