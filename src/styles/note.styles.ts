import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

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
  toolButton: {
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
  title: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '600',
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
  },
  scrollTop: {
    position: 'absolute',
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  scrollTopDimmed: {
    opacity: 0.25,
  },
  scrollTopLabel: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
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
