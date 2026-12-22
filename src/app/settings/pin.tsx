import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { checkPin, loadAccount } from '../../auth/account';
import { PinPad } from '../../components/PinPad';
import { useT } from '../../i18n/I18nProvider';
import { notify } from '../../ui/dialogs';
import { showError } from '../../ui/showError';
import { colors, radius, shadow, spacing } from '../../ui/theme';

type Step = { step: 'current' } | { step: 'new'; current: string } | { step: 'confirm'; current: string; pin: string };

/** Change PIN: current PIN, then the new one twice. */
export default function ChangePinScreen() {
  const t = useT();
  const { changePin } = useAuth();
  const [state, setState] = useState<Step>({ step: 'current' });
  const [error, setError] = useState<string | null>(null);

  async function onPin(pin: string) {
    try {
      if (state.step === 'current') {
        const account = await loadAccount();
        if (!account || !(await checkPin(account, pin))) {
          setError(t('auth.wrongPinShort'));
          return;
        }
        setError(null);
        setState({ step: 'new', current: pin });
      } else if (state.step === 'new') {
        setError(null);
        setState({ step: 'confirm', current: state.current, pin });
      } else {
        if (pin !== state.pin) {
          setError(t('auth.pinMismatch'));
          setState({ step: 'new', current: state.current });
          return;
        }
        if (await changePin(state.current, pin)) {
          notify(t('auth.changePin'), t('auth.pinChanged'));
          router.back();
        }
      }
    } catch (e) {
      showError(t, e);
    }
  }

  const title = state.step === 'current' ? t('auth.currentPin') : state.step === 'new' ? t('auth.newPin') : t('auth.confirmPin');

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('auth.changePin') }} />
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <PinPad key={state.step} onComplete={onPin} error={error} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.xl,
    ...shadow.card,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
});
