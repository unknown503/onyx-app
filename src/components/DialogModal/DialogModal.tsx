import { type ReactNode, useEffect, useState } from 'react';
import { Animated, BackHandler, Dimensions, Easing, Keyboard, Pressable, View } from 'react-native';

import { spacing } from '../../utils/theme';
import { styles } from './styles';

export type DialogModalProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
};

const OPEN_MS = 110;
const CLOSE_MS = 90;

export function DialogModal({ visible, onClose, children }: DialogModalProps) {
  const [rendered, setRendered] = useState(visible);
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);

  if (visible && !rendered) {
    setRendered(true);
  }

  useEffect(() => {
    if (!rendered) {
      return;
    }
    const show = Keyboard.addListener('keyboardDidShow', (event) =>
      setKeyboardOverlap(
        Math.max(0, Dimensions.get('screen').height - event.endCoordinates.screenY),
      ),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [rendered]);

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

  useEffect(() => {
    if (visible) {
      progress.stopAnimation();
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }

    if (!rendered) {
      return;
    }

    progress.stopAnimation();
    Animated.timing(progress, {
      toValue: 0,
      duration: CLOSE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setRendered(false);
      }
    });
  }, [progress, rendered, visible]);

  if (!rendered) {
    return null;
  }

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Animated.View
        style={[styles.backdrop, { opacity: progress, paddingBottom: spacing.lg + keyboardOverlap }]}
      >
        <Pressable style={styles.scrimTap} onPress={onClose} />
        <Animated.View style={[styles.card, { opacity: progress }]}>{children}</Animated.View>
      </Animated.View>
    </View>
  );
}
