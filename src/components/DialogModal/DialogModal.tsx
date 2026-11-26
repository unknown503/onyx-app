import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Modal, Pressable } from 'react-native';

import { styles } from './styles';

export type DialogModalProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
};

const OPEN_MS = 200;
const CLOSE_MS = 150;

export function DialogModal({ visible, onClose, children }: DialogModalProps) {
  const [rendered, setRendered] = useState(visible);
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));

  if (visible && !rendered) {
    setRendered(true);
  }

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

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1],
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  return (
    <Modal
      visible={rendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={styles.scrimTap} onPress={onClose} />
        <Animated.View
          style={[
            styles.card,
            { opacity: progress, transform: [{ scale }, { translateY }] },
          ]}
        >
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
