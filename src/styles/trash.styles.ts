import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  back: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  backLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  kicker: {
    color: colors.textFaint,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: spacing.md,
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cardBody: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  preview: {
    color: colors.textDim,
    fontSize: 13,
    marginTop: 4,
  },
  when: {
    color: colors.textFaint,
    marginTop: spacing.xs,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'column',
    gap: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restore: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
