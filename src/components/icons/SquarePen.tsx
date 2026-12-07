import Svg, { Path, Rect } from 'react-native-svg';

import type { IconProps } from './types';

export function SquarePen({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth="2" />
      <Path d="M14.5 8.5l2 2L9 18H7v-2l7.5-7.5Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    </Svg>
  );
}