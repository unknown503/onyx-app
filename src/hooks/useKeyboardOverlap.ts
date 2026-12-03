import { type ComponentRef, type RefObject, useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';

const MEASURE_DELAY_MS = 150;

export function useKeyboardOverlap(areaRef: RefObject<ComponentRef<typeof View> | null>) {
  const [overlap, setOverlap] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      setVisible(true);
      const keyboardTop = event.endCoordinates.screenY;
      setTimeout(() => {
        areaRef.current?.measureInWindow((_x, y, _w, height) => {
          setOverlap(Math.max(0, y + height - keyboardTop));
        });
      }, MEASURE_DELAY_MS);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setOverlap(0);
      setVisible(false);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [areaRef]);

  return { overlap, visible };
}
