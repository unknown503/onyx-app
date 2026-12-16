import { type EnrichedMarkdownTextInputInstance } from 'react-native-enriched-markdown';
import { type RefObject } from 'react';
import { Text, View } from 'react-native';
import type { NoteBodyHandle } from '@/components/NoteBody/NoteBody';
import { Touchable } from '@/components/Touchable/Touchable';
import { styles } from './styles';

const formatActions: {
  label: string;
  run: (input: EnrichedMarkdownTextInputInstance) => void;
}[] = [
  { label: 'B', run: (input) => input.toggleBold() },
  { label: 'S', run: (input) => input.toggleStrikethrough() },
  { label: 'H', run: (input) => input.toggleHeading(2) },
  { label: '•', run: (input) => input.toggleUnorderedList() },
  { label: '1.', run: (input) => input.toggleOrderedList() },
  { label: '→', run: (input) => input.indentList() },
  { label: '←', run: (input) => input.outdentList() },
];

export type FormatBarProps = {
  bodyRef: RefObject<NoteBodyHandle | null>;
  bottomInset: number;
  onHeightChange: (height: number) => void;
};

export function FormatBar({ bodyRef, bottomInset, onHeightChange }: FormatBarProps) {
  return (
    <View
      onLayout={(event) => onHeightChange(event.nativeEvent.layout.height)}
      style={[styles.formatBar, { paddingBottom: bottomInset }]}
    >
      <View style={styles.formatBarContent}>
        {formatActions.map((item) => (
          <Touchable
            key={item.label}
            style={styles.formatButton}
            onPress={() => bodyRef.current?.format(item.run)}
          >
            <Text
              style={[
                styles.formatLabel,
                item.label === 'S' && { textDecorationLine: 'line-through' },
              ]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
            {item.label === 'S' && (
              <View style={styles.strikeLine} />
            )}
          </Touchable>
        ))}
        <Touchable style={styles.formatButton} onPress={() => bodyRef.current?.addTask()}>
          <Text style={styles.formatLabel} numberOfLines={1}>
            ☐
          </Text>
        </Touchable>
      </View>
    </View>
  );
}
