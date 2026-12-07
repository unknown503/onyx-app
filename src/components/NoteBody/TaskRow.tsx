import { type ComponentRef, memo, useRef } from 'react';
import { Text, TextInput, View } from 'react-native';

import type { Block } from '@/utils/blocks';
import { colors } from '@/utils/theme';
import { Touchable } from '@/components/Touchable/Touchable';
import { styles } from './styles';

type TaskItem = Extract<Block, { type: 'task' }>['items'][number];

export type TaskRowProps = {
  blockId: string;
  item: TaskItem;
  register: (itemId: string, instance: ComponentRef<typeof TextInput> | null) => void;
  onToggle: (blockId: string, item: TaskItem) => void;
  onChangeText: (blockId: string, itemId: string, text: string) => void;
  onFocus: (blockId: string, itemId: string) => void;
  onCaret: (windowY: number, height: number) => void;
  onSubmit: (blockId: string, itemId: string, caret: number) => void;
  onBackspaceEmpty: (blockId: string, itemId: string) => void;
  onBackspaceStart: (blockId: string, itemId: string) => void;
};

export const TaskRow = memo(function TaskRow({
  blockId,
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
        onPress={() => onToggle(blockId, item)}
        accessibilityLabel={item.checked ? 'Mark as not done' : 'Mark as done'}
      >
        <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
          {item.checked ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
      </Touchable>
      <TextInput
        ref={(instance) => {
          inputRef.current = instance;
          register(item.id, instance);
        }}
        value={item.text}
        onChangeText={(text) => onChangeText(blockId, item.id, text)}
        onFocus={() => {
          onFocus(blockId, item.id);
          reportCaret();
        }}
        onSelectionChange={(event) => {
          selection.current = event.nativeEvent.selection;
          reportCaret();
        }}
        onSubmitEditing={() => onSubmit(blockId, item.id, selection.current.start)}
        onKeyPress={(event) => {
          if (event.nativeEvent.key !== 'Backspace') {
            return;
          }
          if (item.text.length === 0) {
            onBackspaceEmpty(blockId, item.id);
          } else if (selection.current.start === 0 && selection.current.end === 0) {
            onBackspaceStart(blockId, item.id);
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
});
