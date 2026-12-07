import Svg, { Circle, Line } from 'react-native-svg';

import type { IconProps } from './types';

export function Share({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="6" cy="12" r="2.5" stroke={color} strokeWidth="2" />
      <Circle cx="17" cy="5" r="2.5" stroke={color} strokeWidth="2" />
      <Circle cx="17" cy="19" r="2.5" stroke={color} strokeWidth="2" />
      <Line x1="8.2" y1="10.8" x2="14.8" y2="6.2" stroke={color} strokeWidth="2" />
      <Line x1="8.2" y1="13.2" x2="14.8" y2="17.8" stroke={color} strokeWidth="2" />
    </Svg>
  );
}