import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hideToast, useToast } from '@/utils/toast';
import { colors, spacing } from '@/utils/theme';
import { Touchable } from '@/components/Touchable/Touchable';

export function ToastHost() {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  if (!toast) {
    return null;
  }
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: spacing.lg + insets.bottom }]}
    >
      <View style={styles.toast}>
        <Text style={styles.message} numberOfLines={2}>
          {toast.message}
        </Text>
        <Touchable
          style={styles.action}
          onPress={() => {
            hideToast();
            toast.onAction();
          }}
        >
          <Text style={styles.actionLabel}>{toast.actionLabel}</Text>
        </Touchable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 10,
    elevation: 10,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingVertical: spacing.xs,
    maxWidth: 480,
    width: '100%',
    overflow: 'hidden',
  },
  message: { flex: 1, color: colors.text, fontSize: 14 },
  action: { paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, borderRadius: 8 },
  actionLabel: { color: colors.accentSoft, fontSize: 14, fontWeight: '700' },
});
