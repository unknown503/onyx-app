import {
  Platform,
  Pressable,
  type PressableProps,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type TouchableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  borderless?: boolean;
};

const RIPPLE_COLOR = 'rgba(230, 230, 235, 0.16)';

export function Touchable({ style, borderless, ...rest }: TouchableProps) {
  const flat = StyleSheet.flatten(style);
  const isAndroid = Platform.OS === 'android';
  const rounded = isAndroid && flat?.borderRadius !== undefined;
  const width = typeof flat?.width === 'number' ? flat.width : undefined;
  const circular =
    rounded &&
    width !== undefined &&
    width === flat?.height &&
    (flat?.borderRadius as number) >= width / 2;

  return (
    <Pressable
      android_ripple={
        circular
          ? { color: RIPPLE_COLOR, borderless: true, radius: (width as number) / 2 }
          : { color: RIPPLE_COLOR, borderless: borderless ?? false }
      }
      style={({ pressed }) => [
        style,
        rounded && !circular && { overflow: 'hidden' },
        pressed && { opacity: 0.78 },
      ]}
      {...rest}
    />
  );
}
