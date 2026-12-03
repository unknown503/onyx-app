import { StyleSheet } from 'react-native';

import { colors, spacing } from '../../utils/theme';

export const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  toolButton: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dotsButton: {
    paddingHorizontal: 13,
  },
  dots: {
    gap: 3,
    alignItems: 'center',
    justifyContent: 'center',
    height: 18,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textDim,
  },
  backLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  titleSlot: {
    flex: 1,
    justifyContent: 'center',
  },
  compactTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  status: {
    color: colors.textFaint,
    fontSize: 12,
    textAlign: 'center',
  },
  statusFailed: {
    color: colors.danger,
  },
});
