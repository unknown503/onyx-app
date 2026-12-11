import { Animated, Text, View } from 'react-native';

import type { NoteSaveStatus } from '@/types';
import { Touchable } from '@/components/Touchable/Touchable';
import { SharingDot } from '@/components/SharingIndicator/SharingIndicator';
import { ArrowLeft, MoreVertical } from '@/components/icons';
import { colors } from '@/utils/theme';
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
      <Touchable onPress={onBack} style={styles.toolButton} accessibilityLabel="Back">
        <ArrowLeft size={18} color={colors.text} />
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
      <SharingDot />
      <Touchable
        onPress={onMore}
        style={styles.toolButton}
        accessibilityLabel="More actions"
      >
        <MoreVertical size={18} color={colors.text} />
      </Touchable>
    </View>
  );
}
