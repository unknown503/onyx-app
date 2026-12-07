import Svg, { Path } from 'react-native-svg';

import type { IconProps } from './types';

export function FolderOpen({ size = 24, color = '#FFFFFF' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <Path
        d="M3 9h16a1 1 0 0 1 1 1.2l-1.5 8A2 2 0 0 1 16.5 20H5a2 2 0 0 1-2-2V9Z"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </Svg>
  );
}