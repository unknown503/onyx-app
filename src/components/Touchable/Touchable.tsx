import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type TouchableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  borderless?: boolean;
};

const RIPPLE_COLOR = 'rgba(230, 230, 235, 0.16)';

export function Touchable({ style, borderless, ...rest }: TouchableProps) {
  return (
    <Pressable
      android_ripple={{ color: RIPPLE_COLOR, borderless: borderless ?? false }}
      style={({ pressed }) => [style, pressed && { opacity: 0.78 }]}
      {...rest}
    />
  );
}
