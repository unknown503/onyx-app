import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

export const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  cardSelect: {
    borderWidth: 2,
    borderColor: '#4A4A55',
  },
  cardSelected: {
    borderColor: colors.accent,
  },
  pressed: {
    opacity: 0.78,
  },
  stripe: {
    width: 3,
  },
  body: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  pin: {
    color: colors.amber,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 11,
    fontWeight: '600',
  },
  preview: {
    color: colors.textDim,
    fontSize: 13,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  folder: {
    fontSize: 12,
    fontWeight: '500',
  },
  when: {
    color: colors.textFaint,
    fontSize: 12,
  },
});
