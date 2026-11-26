import { Pressable, Text, View } from 'react-native';

import { styles } from './styles';

export type ChipProps = {
  label: string;
  color: string;
  active: boolean;
  onPress: () => void;
};

export function Chip({ label, color, active, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        active && { borderColor: color },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </Pressable>
  );
}
