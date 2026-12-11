import { useState } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  StyleSheet,
  type StyleProp,
  View,
  type ViewStyle,
} from 'react-native';

type TouchableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  borderless?: boolean;
};

const RIPPLE_COLOR = 'rgba(230, 230, 235, 0.16)';

const OUTER_STYLE = /^(?:width|height|min|max|flex(?:Grow|Shrink|Basis)?$|alignSelf|position|top|left|right|bottom|zIndex|margin|aspectRatio|backgroundColor|border|elevation|shadow|opacity)/;

function splitStyle(flat: ViewStyle): { outer: ViewStyle; inner: ViewStyle } {
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    (OUTER_STYLE.test(key) ? outer : inner)[key] = value;
  }
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

export function Touchable({
  style,
  borderless,
  onPressIn,
  onPressOut,
  ...rest
}: TouchableProps) {
  const [pressed, setPressed] = useState(false);
  const flat = StyleSheet.flatten(style);
  const isAndroid = Platform.OS === 'android';
  const hasCornerRadius =
    flat?.borderTopLeftRadius !== undefined ||
    flat?.borderTopRightRadius !== undefined ||
    flat?.borderBottomLeftRadius !== undefined ||
    flat?.borderBottomRightRadius !== undefined;
  const rounded = isAndroid && (flat?.borderRadius !== undefined || hasCornerRadius);
  const width = typeof flat?.width === 'number' ? flat.width : undefined;
  const circular =
    rounded &&
    width !== undefined &&
    width === flat?.height &&
    (flat?.borderRadius as number) >= width / 2;

  if (rounded && !circular && flat) {
    const { outer, inner } = splitStyle(flat);
    return (
      <View style={[outer, { overflow: 'hidden' }, pressed && { opacity: 0.78 }]}>
        <Pressable
          android_ripple={{ color: RIPPLE_COLOR, borderless: false }}
          style={[inner, { flexGrow: 1, alignSelf: 'stretch' }]}
          onPressIn={(event) => {
            setPressed(true);
            onPressIn?.(event);
          }}
          onPressOut={(event) => {
            setPressed(false);
            onPressOut?.(event);
          }}
          {...rest}
        />
      </View>
    );
  }

  return (
    <Pressable
      android_ripple={
        circular
          ? { color: RIPPLE_COLOR, borderless: true, radius: (width as number) / 2 }
          : { color: RIPPLE_COLOR, borderless: borderless ?? false }
      }
      style={({ pressed: isPressed }) => [style, isPressed && { opacity: 0.78 }]}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      {...rest}
    />
  );
}
