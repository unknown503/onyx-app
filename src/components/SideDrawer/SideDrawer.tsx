import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  PanResponder,
  Pressable,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  DRAWER_CLOSE_MS,
  DRAWER_MAX_WIDTH,
  DRAWER_OPEN_MS,
  DRAWER_SNAP_MS,
  DRAWER_WIDTH_RATIO,
  SWIPE_AXIS_RATIO,
  SWIPE_CLOSE_RATIO,
  SWIPE_CLOSE_VELOCITY,
  SWIPE_START_DX,
} from './constants';
import { styles } from './styles';

export type SideDrawerProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function SideDrawer({ open, onClose, children }: SideDrawerProps) {
  const { width: windowWidth } = useWindowDimensions();
  const drawerWidth = Math.min(Math.round(windowWidth * DRAWER_WIDTH_RATIO), DRAWER_MAX_WIDTH);

  const [progress] = useState(() => new Animated.Value(open ? 1 : 0));

  useEffect(() => {
    progress.stopAnimation();
    Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: open ? DRAWER_OPEN_MS : DRAWER_CLOSE_MS,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [open, progress]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [open, onClose]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dx < SWIPE_START_DX && Math.abs(gesture.dx) > Math.abs(gesture.dy) * SWIPE_AXIS_RATIO,
        onPanResponderMove: (_, gesture) => {
          const next = Math.max(0, Math.min(1, 1 + gesture.dx / drawerWidth));
          progress.setValue(next);
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -drawerWidth * SWIPE_CLOSE_RATIO || gesture.vx < SWIPE_CLOSE_VELOCITY) {
            onClose();
          } else {
            Animated.timing(progress, {
              toValue: 1,
              duration: DRAWER_SNAP_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.timing(progress, {
            toValue: 1,
            duration: DRAWER_SNAP_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        },
      }),
    [drawerWidth, onClose, progress],
  );

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-drawerWidth, 0],
  });

  return (
    <View style={styles.root} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable style={styles.scrimTap} onPress={onClose} />
      </Animated.View>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.drawer,
          {
            width: drawerWidth,
            transform: [{ translateX }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
