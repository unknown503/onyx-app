import { useState } from 'react';
import { Animated, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

const KICKER_MS = 140;
const COMPACT_HIDE_ABOVE = 40;
const COMPACT_SHOW_BELOW = 8;

export function useCompactHeader() {
  const [compact, setCompact] = useState(false);
  const [kicker] = useState(() => new Animated.Value(1));

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const offset = event.nativeEvent.contentOffset.y;
    const next = compact ? offset > COMPACT_SHOW_BELOW : offset > COMPACT_HIDE_ABOVE;
    if (next === compact) {
      return;
    }
    setCompact(next);
    Animated.timing(kicker, {
      toValue: next ? 0 : 1,
      duration: KICKER_MS,
      useNativeDriver: false,
    }).start();
  }

  return { kicker, onScroll };
}
