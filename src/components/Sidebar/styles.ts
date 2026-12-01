import { StyleSheet } from 'react-native';

import { colors, spacing } from '../../theme';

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
  pressed: {
    opacity: 0.78,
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
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
  },
  manageLabel: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  manageAction: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  manageActionText: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: '600',
  },
  manageDeleteText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  folderControls: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  create: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  createLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  manageToggle: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: 'center',
  },
  manageToggleActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceAlt,
  },
  manageToggleLabel: {
    color: colors.textDim,
    fontSize: 14,
    fontWeight: '600',
  },
  manageToggleLabelActive: {
    color: colors.text,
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
