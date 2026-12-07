import Svg, { Circle, Line } from 'react-native-svg';

import type { IconProps } from './types';

export function SearchX({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth="2" />
      <Line x1="16.5" y1="16.5" x2="21" y2="21" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Line x1="8.5" y1="8.5" x2="13.5" y2="13.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Line x1="13.5" y1="8.5" x2="8.5" y2="13.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}