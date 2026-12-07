import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  back: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  backLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '600',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  intro: {
    color: colors.textDim,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  section: {
    color: colors.textFaint,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  address: {
    flex: 1,
    color: colors.text,
    fontSize: 18,
  },
  pin: {
    flex: 1,
    color: colors.text,
    fontSize: 36,
    fontWeight: '600',
    letterSpacing: 8,
  },
  copy: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  copyLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  statusLabel: {
    color: colors.textDim,
    fontSize: 15,
  },
  statusValue: {
    color: colors.text,
    fontSize: 15,
  },
  warning: {
    color: colors.amber,
    fontSize: 13,
    lineHeight: 18,
    marginTop: spacing.md,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  note: {
    color: colors.textFaint,
    fontSize: 13,
    lineHeight: 18,
    marginTop: spacing.md,
  },
  button: {
    marginTop: spacing.md,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: colors.accent,
  },
  buttonDanger: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  buttonLabel: {
    color: colors.onFilled,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonLabelDanger: {
    color: colors.danger,
  },
});
