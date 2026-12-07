import { Animated, Text, View } from 'react-native';

import type { NoteSaveStatus } from '@/types';
import { Touchable } from '@/components/Touchable/Touchable';
import { styles } from './styles';

const TITLE_FADE_START = 20;
const TITLE_FADE_END = 60;

export type NoteToolbarProps = {
  title: string;
  status: NoteSaveStatus;
  scrollY: Animated.Value;
  onBack: () => void;
  onMore: () => void;
};

export function NoteToolbar({ title, status, scrollY, onBack, onMore }: NoteToolbarProps) {
  const titleOpacity = scrollY.interpolate({
    inputRange: [TITLE_FADE_START, TITLE_FADE_END],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const titleShift = scrollY.interpolate({
    inputRange: [TITLE_FADE_START, TITLE_FADE_END],
    outputRange: [8, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.toolbar}>
      <Touchable onPress={onBack} style={styles.toolButton}>
        <Text style={styles.backLabel}>Back</Text>
      </Touchable>
      <View style={styles.titleSlot}>
        {title.trim() ? (
          <Animated.Text
            numberOfLines={1}
            style={[
              styles.compactTitle,
              { opacity: titleOpacity, transform: [{ translateY: titleShift }] },
            ]}
          >
            {title.trim()}
          </Animated.Text>
        ) : null}
      </View>
      <Text style={[styles.status, status === 'Failed' && styles.statusFailed]}>{status}</Text>
      <Touchable
        onPress={onMore}
        style={[styles.toolButton, styles.dotsButton]}
        accessibilityLabel="More actions"
      >
        <View style={styles.dots}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
      </Touchable>
    </View>
  );
}
