import { StyleSheet } from 'react-native';
import { colors, radius, spacing } from './theme';

/** Shared styles for the add/edit forms. */
export const formStyles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  label: { fontSize: 14, fontWeight: '600', color: colors.muted, marginTop: spacing.lg, marginBottom: spacing.sm },
  hint: { color: colors.muted, marginTop: spacing.xs, fontSize: 13 },
  errorText: { color: colors.danger, marginTop: spacing.xs },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    fontSize: 16,
    color: colors.text,
  },
  save: { marginTop: spacing.xl },
  delete: { marginTop: spacing.md },
});
