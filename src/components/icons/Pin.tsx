import Svg, { Line, Path } from 'react-native-svg';

import type { IconProps } from './types';

export function Pin({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Line x1="12" y1="14" x2="12" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}