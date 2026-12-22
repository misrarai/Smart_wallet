import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { PIN_LENGTH } from '../auth/account';
import { useT } from '../i18n/I18nProvider';
import { Icon } from '../ui/Icon';
import { colors, spacing } from '../ui/theme';

interface Props {
  /** Called once all digits are in; the dots clear when it finishes. */
  onComplete(pin: string): void | Promise<void>;
  error?: string | null;
  disabled?: boolean;
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

/** PIN dots + number keypad. On a laptop the keyboard digits and Backspace work too. */
export function PinPad({ onComplete, error, disabled }: Props) {
  const t = useT();
  const [pin, setPin] = useState('');
  const pinRef = useRef('');
  const busy = useRef(false);

  const update = (next: string) => {
    pinRef.current = next;
    setPin(next);
  };

  const press = useCallback(
    async (digit: string) => {
      if (disabled || busy.current || pinRef.current.length >= PIN_LENGTH) return;
      const next = pinRef.current + digit;
      update(next);
      if (next.length === PIN_LENGTH) {
        busy.current = true;
        try {
          await onComplete(next);
        } finally {
          busy.current = false;
          update('');
        }
      }
    },
    [disabled, onComplete],
  );

  const backspace = useCallback(() => {
    if (disabled || busy.current) return;
    update(pinRef.current.slice(0, -1));
  }, [disabled]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') backspace();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [press, backspace]);

  return (
    <View style={styles.wrap}>
      <View style={styles.dots} accessibilityLabel={t('auth.pinEntered', { count: pin.length, total: PIN_LENGTH })}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled, !!error && styles.dotError]} />
        ))}
      </View>
      <Text style={styles.error} accessibilityLiveRegion="polite">
        {error ?? ' '}
      </Text>

      <View style={[styles.pad, disabled && styles.disabled]}>
        {ROWS.map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((d) => (
              <Key key={d} label={d} onPress={() => press(d)} disabled={disabled} />
            ))}
          </View>
        ))}
        <View style={styles.row}>
          <View style={[styles.key, styles.keyPlain]} />
          <Key label="0" onPress={() => press('0')} disabled={disabled} />
          <Pressable
            onPress={backspace}
            disabled={disabled}
            style={({ pressed }) => [styles.key, styles.keyPlain, pressed && styles.keyPressed]}
            accessibilityRole="button"
            accessibilityLabel={t('auth.delete')}
          >
            <Icon name="backspace-outline" size={24} color={colors.text} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Key({ label, onPress, disabled }: { label: string; onPress(): void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={styles.keyText}>{label}</Text>
    </Pressable>
  );
}

const KEY = 68;

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.primary },
  dotFilled: { backgroundColor: colors.primary },
  dotError: { borderColor: colors.danger },
  error: { color: colors.danger, fontSize: 13, fontWeight: '600', marginTop: spacing.md, minHeight: 18, textAlign: 'center' },
  pad: { marginTop: spacing.md, gap: spacing.md },
  disabled: { opacity: 0.4 },
  row: { flexDirection: 'row', gap: spacing.xl },
  key: {
    width: KEY,
    height: KEY,
    borderRadius: KEY / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  keyPlain: { backgroundColor: 'transparent' },
  keyPressed: { backgroundColor: '#D6E4FF' },
  keyText: { fontSize: 26, fontWeight: '600', color: colors.primaryDark },
});
