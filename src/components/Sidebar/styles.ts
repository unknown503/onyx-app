import { StyleSheet } from 'react-native';

import { colors, spacing } from '../../utils/theme';

export const styles = StyleSheet.create({
  panel: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderRightWidth: 1,
    borderRightColor: colors.line,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  settings: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsIcon: {
    color: colors.textDim,
    fontSize: 22,
  },
  kicker: {
    color: colors.textFaint,
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  brand: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '600',
    marginTop: 2,
    marginBottom: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.md,
  },
  section: {
    color: colors.textFaint,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionLabel: {
    color: colors.textFaint,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  addFolder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFolders: {
    color: colors.textFaint,
    fontSize: 14,
    paddingVertical: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
  },
  rowActive: {
    backgroundColor: colors.surfaceAlt,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowLabel: {
    flex: 1,
    color: colors.textDim,
    fontSize: 15,
  },
  rowLabelActive: {
    color: colors.text,
    fontWeight: '600',
  },
  count: {
    color: colors.textFaint,
    fontSize: 12,
  },
  trash: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
  },
  trashLabel: {
    color: colors.textDim,
    fontSize: 14,
  },
  trashCount: {
    color: colors.textFaint,
    fontSize: 12,
  },
});
