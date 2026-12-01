import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '../../haptics';
import { colors, spacing } from '../../theme';
import { Touchable } from '../Touchable/Touchable';

export type ActionsSheetProps = {
  visible: boolean;
  title: string;
  pinned: boolean;
  onClose: () => void;
  onShare: () => void;
  onTogglePin: () => void;
  onTrash: () => void;
};

const OPEN_MS = 220;
const CLOSE_MS = 160;
const SLIDE_DISTANCE = 320;
const DISMISS_DRAG = 80;

function SheetContent({
  visible,
  onHidden,
  title,
  pinned,
  onClose,
  onShare,
  onTogglePin,
  onTrash,
}: ActionsSheetProps & { onHidden: () => void }) {
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 4,
        onPanResponderMove: (_, gesture) => drag.setValue(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > DISMISS_DRAG || gesture.vy > 0.8) {
            onClose();
            return;
          }
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [drag, onClose],
  );

  useEffect(() => {
    if (visible) {
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: CLOSE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onHidden();
      }
    });
  }, [visible, progress, drag, onHidden]);

  function choose(action: () => void) {
    haptics.tap();
    onClose();
    action();
  }

  return (
    <>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: insets.bottom + spacing.md,
            transform: [
              {
                translateY: Animated.add(
                  progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [SLIDE_DISTANCE, 0],
                  }),
                  drag,
                ),
              },
            ],
          },
        ]}
      >
        <View style={styles.grabArea} {...pan.panHandlers}>
          <View style={styles.handle} />
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        </View>
        <Touchable style={styles.option} onPress={() => choose(onShare)}>
          <Text style={styles.label}>Share</Text>
        </Touchable>
        <Touchable style={styles.option} onPress={() => choose(onTogglePin)}>
          <Text style={styles.label}>{pinned ? 'Unpin' : 'Pin'}</Text>
        </Touchable>
        <Touchable style={styles.option} onPress={() => choose(onTrash)}>
          <Text style={[styles.label, styles.danger]}>Move to trash</Text>
        </Touchable>
      </Animated.View>
    </>
  );
}

export function ActionsSheet(props: ActionsSheetProps) {
  const [rendered, setRendered] = useState(props.visible);
  const { visible, onClose } = props;

  if (visible && !rendered) {
    setRendered(true);
  }

  const hide = useCallback(() => setRendered(false), []);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [visible, onClose]);

  if (!rendered) {
    return null;
  }

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <SheetContent {...props} onHidden={hide} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 100, elevation: 100 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgElevated,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.line,
  },
  grabArea: { paddingTop: spacing.sm },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginBottom: spacing.sm,
  },
  title: {
    color: colors.textFaint,
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  option: { paddingHorizontal: spacing.lg, paddingVertical: 15 },
  label: { color: colors.text, fontSize: 16 },
  danger: { color: colors.danger },
});
