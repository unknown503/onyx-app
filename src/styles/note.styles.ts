import { StyleSheet } from 'react-native';

import { colors, spacing } from '../theme';

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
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
  toolActive: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.amber,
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
  toolText: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: '600',
  },
  toolTextActive: {
    color: colors.amber,
  },
  backLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  danger: {
    color: colors.danger,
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
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },
  whenLong: {
    color: colors.textFaint,
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  folderSection: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  label: {
    color: colors.textFaint,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  chipsScroll: {
    flexGrow: 0,
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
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
  },
  formatLabel: {
    color: colors.text,
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
  },
  body: {
    flexGrow: 1,
    minHeight: 240,
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
    marginTop: spacing.sm,
  },
  missing: {
    color: colors.text,
    fontSize: 16,
    margin: spacing.lg,
  },
  missingBack: {
    alignSelf: 'flex-start',
    marginLeft: spacing.lg,
  },
});
