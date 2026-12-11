import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

export const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    marginTop: spacing.sm,
  },
  text: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
  },
  textLast: {
    flexGrow: 1,
    minHeight: 240,
  },
  textLastWrap: {
    flexGrow: 1,
  },
  linkPill: {
    position: 'absolute',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    elevation: 4,
  },
  linkPillLabel: {
    color: colors.accentSoft,
    fontSize: 13,
    fontWeight: '600',
  },
  textMiddle: {
    minHeight: 32,
  },
  taskGapBefore: {
    marginTop: 24,
  },
  taskGapAfter: {
    marginBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.textFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkmark: {
    color: colors.onFilled,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 16,
  },
  hit: {
    padding: spacing.xs,
    marginTop: 1,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: 4,
  },
  inputChecked: {
    color: colors.textFaint,
    textDecorationLine: 'line-through',
  },
});
