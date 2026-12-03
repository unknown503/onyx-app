import { type ComponentRef } from 'react';
import { Text, TextInput, View } from 'react-native';

import type { Block } from '../../utils/blocks';
import { colors } from '../../utils/theme';
import { Touchable } from '../Touchable/Touchable';
import { styles } from './styles';

type TaskItem = Extract<Block, { type: 'task' }>['items'][number];

export type TaskRowProps = {
  item: TaskItem;
  register: (instance: ComponentRef<typeof TextInput> | null) => void;
  onToggle: () => void;
  onChangeText: (text: string) => void;
  onFocus: () => void;
  onSubmit: () => void;
  onBackspaceEmpty: () => void;
};

export function TaskRow({
  item,
  register,
  onToggle,
  onChangeText,
  onFocus,
  onSubmit,
  onBackspaceEmpty,
}: TaskRowProps) {
  return (
    <View style={styles.row}>
      <Touchable
        style={styles.hit}
        onPress={onToggle}
        accessibilityLabel={item.checked ? 'Mark as not done' : 'Mark as done'}
      >
        <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
          {item.checked ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
      </Touchable>
      <TextInput
        ref={register}
        value={item.text}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onSubmitEditing={onSubmit}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === 'Backspace' && item.text.length === 0) {
            onBackspaceEmpty();
          }
        }}
        submitBehavior="blurAndSubmit"
        returnKeyType="next"
        placeholder="List item"
        placeholderTextColor={colors.textFaint}
        cursorColor={colors.accent}
        selectionColor={colors.accentSoft}
        style={[styles.input, item.checked && styles.inputChecked]}
      />
    </View>
  );
}
