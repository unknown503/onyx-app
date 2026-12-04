import { type ComponentRef, useRef } from 'react';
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
  onCaret: (windowY: number, height: number) => void;
  onSubmit: (caret: number) => void;
  onBackspaceEmpty: () => void;
  onBackspaceStart: () => void;
};

export function TaskRow({
  item,
  register,
  onToggle,
  onChangeText,
  onFocus,
  onCaret,
  onSubmit,
  onBackspaceEmpty,
  onBackspaceStart,
}: TaskRowProps) {
  const selection = useRef({ start: 0, end: 0 });
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  function reportCaret() {
    inputRef.current?.measureInWindow((_x, y, _w, height) => onCaret(y, height));
  }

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
        ref={(instance) => {
          inputRef.current = instance;
          register(instance);
        }}
        value={item.text}
        onChangeText={onChangeText}
        onFocus={() => {
          onFocus();
          reportCaret();
        }}
        onSelectionChange={(event) => {
          selection.current = event.nativeEvent.selection;
          reportCaret();
        }}
        onSubmitEditing={() => onSubmit(selection.current.start)}
        onKeyPress={(event) => {
          if (event.nativeEvent.key !== 'Backspace') {
            return;
          }
          if (item.text.length === 0) {
            onBackspaceEmpty();
          } else if (selection.current.start === 0 && selection.current.end === 0) {
            onBackspaceStart();
          }
        }}
        multiline
        submitBehavior="submit"
        placeholder="List item"
        placeholderTextColor={colors.textFaint}
        cursorColor={colors.accent}
        selectionColor={colors.accentSoft}
        style={[styles.input, item.checked && styles.inputChecked]}
      />
    </View>
  );
}
