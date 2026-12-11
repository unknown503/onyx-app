import { router, usePathname } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Touchable } from '@/components/Touchable/Touchable';
import { getSharing, subscribeSharing } from '@/lan/sharing';
import { colors } from '@/utils/theme';

export function SharingIndicator() {
  const sharing = useSyncExternalStore(subscribeSharing, getSharing);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  if (!sharing || pathname === '/share' || pathname.startsWith('/note')) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 16 }]}>
      <Touchable style={styles.pill} onPress={() => router.push('/share')}>
        <View style={styles.dot} />
        <Text style={styles.label}>Sharing over LAN</Text>
      </Touchable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    elevation: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4F9D85' },
  dotButton: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  label: { color: colors.text, fontSize: 13, fontWeight: '600' },
});

export function SharingDot() {
  const sharing = useSyncExternalStore(subscribeSharing, getSharing);
  if (!sharing) {
    return null;
  }
  return (
    <Touchable
      style={styles.dotButton}
      onPress={() => router.push('/share')}
      accessibilityLabel="Sharing over LAN"
    >
      <View style={styles.dot} />
    </Touchable>
  );
}
