import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

export const styles = StyleSheet.create({
  formatBar: {
    marginHorizontal: -spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bgElevated,
  },
  formatBarContent: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  formatButton: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    position: 'relative',
  },
  formatLabel: {
    color: colors.text,
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  strikeLine: {
    position: 'absolute',
    height: 1,
    backgroundColor: colors.text,
    left: 14,
    right: 14,
  },
});
