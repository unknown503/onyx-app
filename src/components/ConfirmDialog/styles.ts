import { StyleSheet } from 'react-native';

import { colors, spacing } from '../../utils/theme';

export const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '600',
  },
  message: {
    color: colors.textDim,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  actionsStack: {
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  button: {
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonStack: {
    width: '100%',
    paddingVertical: 12,
  },
  buttonAccent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  buttonDanger: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.danger,
  },
  pressed: {
    opacity: 0.78,
  },
  label: {
    color: colors.textDim,
    fontSize: 14,
    fontWeight: '600',
  },
  labelAccent: {
    color: colors.onFilled,
    fontWeight: '700',
  },
  labelDanger: {
    color: colors.danger,
  },
});
