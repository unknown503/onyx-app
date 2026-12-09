import { Platform, StyleSheet } from 'react-native';

import { colors, spacing } from '@/utils/theme';

export const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  pressed: {
    opacity: 0.78,
  },
  loading: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.md,
    flexGrow: 1,
  },
  fab: {
    position: 'absolute',
    right: spacing.md,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: colors.overlay,
        shadowOpacity: 0.4,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 6,
      },
    }),
  },
  fabDanger: {
    backgroundColor: colors.danger,
  },
  fabPlus: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPlusHorizontal: {
    position: 'absolute',
    width: 24,
    height: 2.5,
    borderRadius: 1.25,
    backgroundColor: colors.onFilled,
  },
  fabPlusVertical: {
    position: 'absolute',
    width: 2.5,
    height: 24,
    borderRadius: 1.25,
    backgroundColor: colors.onFilled,
  },
});
