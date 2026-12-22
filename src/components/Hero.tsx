import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { gradients, radius, shadow, spacing } from '../ui/theme';

/** Gradient card (blue by default) for the most important number on a screen. */
export function Hero({
  children,
  style,
  colors = gradients.hero,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  colors?: readonly [string, string, ...string[]];
}) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, style]}>
      {children}
    </LinearGradient>
  );
}

/** Text styles for use on the gradient. */
export const heroText = StyleSheet.create({
  label: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  big: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 2 },
  small: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  value: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginTop: 2 },
});

const styles = StyleSheet.create({
  hero: {
    borderRadius: radius.xl,
    padding: spacing.lg + 4,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.raised,
  },
});
