import {
  type ComponentRef,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Text, TextInput, View } from 'react-native';
import {
  EnrichedMarkdownTextInput,
  type EnrichedMarkdownTextInputInstance,
} from 'react-native-enriched-markdown';

import {
  type Block,
  newTaskItem,
  newTextBlock,
  normalizeBlocks,
  parseBlocks,
  serializeBlocks,
} from '../../utils/blocks';
import { haptics } from '../../utils/haptics';
import { colors } from '../../utils/theme';
import { Touchable } from '../Touchable/Touchable';
import { styles } from './styles';

export type NoteBodyHandle = {
  format: (run: (input: EnrichedMarkdownTextInputInstance) => void) => void;
  addTask: () => void;
};

type NoteBodyProps = {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  ref?: Ref<NoteBodyHandle>;
};

type Focus = { kind: 'text'; id: string } | { kind: 'task'; blockId: string; itemId: string };

export function NoteBody({ initialMarkdown, onChange, ref }: NoteBodyProps) {
  const [blocks, setBlocks] = useState(() => parseBlocks(initialMarkdown));
  const blocksRef = useRef(blocks);
  const focusRef = useRef<Focus | null>(null);
  const pendingFocus = useRef<Focus | null>(null);
  const textInputs = useRef<Record<string, EnrichedMarkdownTextInputInstance | null>>({});
  const taskInputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({});

  function commit(next: Block[]) {
    const normalized = normalizeBlocks(next);
    blocksRef.current = normalized;
    setBlocks(normalized);
    onChange(serializeBlocks(normalized));
  }

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) {
      return;
    }
    pendingFocus.current = null;
    if (target.kind === 'text') {
      textInputs.current[target.id]?.focus();
    } else {
      taskInputs.current[target.itemId]?.focus();
    }
  }, [blocks]);

  function lastTextBlockId(): string {
    const current = blocksRef.current;
    for (let index = current.length - 1; index >= 0; index -= 1) {
      if (current[index].type === 'text') {
        return current[index].id;
      }
    }
    return current[0].id;
  }

  function addTask() {
    haptics.tap();
    const current = blocksRef.current;
    const focus = focusRef.current;

    if (focus?.kind === 'task') {
      const item = newTaskItem();
      commit(
        current.map((block) => {
          if (block.type !== 'task' || block.id !== focus.blockId) {
            return block;
          }
          const index = block.items.findIndex((entry) => entry.id === focus.itemId);
          const items = [...block.items];
          items.splice(index + 1, 0, item);
          return { ...block, items };
        }),
      );
      pendingFocus.current = { kind: 'task', blockId: focus.blockId, itemId: item.id };
      return;
    }

    const afterId = focus?.kind === 'text' ? focus.id : lastTextBlockId();
    const index = current.findIndex((block) => block.id === afterId);
    const item = newTaskItem();
    const taskBlock: Block = { id: `${item.id}-block`, type: 'task', items: [item] };
    const next = [...current];
    next.splice(index + 1, 0, taskBlock);
    commit(next);
    pendingFocus.current = { kind: 'task', blockId: taskBlock.id, itemId: item.id };
  }

  useImperativeHandle(ref, () => ({
    format: (run) => {
      const focus = focusRef.current;
      const id = focus?.kind === 'text' ? focus.id : null;
      const input = id ? textInputs.current[id] : null;
      if (input) {
        haptics.tap();
        run(input);
      }
    },
    addTask,
  }));

  function removeBlockAt(list: Block[], index: number): { blocks: Block[]; focusId: string } {
    const next = list.filter((_, position) => position !== index);
    const before = next[index - 1];
    const after = next[index];
    if (before?.type === 'text' && after?.type === 'text') {
      const merged = newTextBlock([before.text, after.text].filter(Boolean).join('\n'));
      next.splice(index - 1, 2, merged);
      return { blocks: next, focusId: merged.id };
    }
    return { blocks: next, focusId: (after?.type === 'text' ? after : before)?.id ?? '' };
  }

  function updateItem(
    blockId: string,
    itemId: string,
    patch: { text?: string; checked?: boolean },
  ) {
    commit(
      blocksRef.current.map((block) =>
        block.type === 'task' && block.id === blockId
          ? {
              ...block,
              items: block.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
            }
          : block,
      ),
    );
  }

  function submitItem(blockId: string, itemId: string) {
    const current = blocksRef.current;
    const blockIndex = current.findIndex((block) => block.id === blockId);
    const block = current[blockIndex];
    if (block?.type !== 'task') {
      return;
    }
    const itemIndex = block.items.findIndex((item) => item.id === itemId);
    const item = block.items[itemIndex];
    const isLast = itemIndex === block.items.length - 1;

    if (item.text.length === 0 && isLast) {
      removeItem(blockId, itemId, 'after');
      return;
    }

    const created = newTaskItem();
    const items = [...block.items];
    items.splice(itemIndex + 1, 0, created);
    commit(current.map((entry) => (entry === block ? { ...block, items } : entry)));
    pendingFocus.current = { kind: 'task', blockId, itemId: created.id };
  }

  function removeItem(blockId: string, itemId: string, focusTarget: 'before' | 'after') {
    const current = blocksRef.current;
    const blockIndex = current.findIndex((block) => block.id === blockId);
    const block = current[blockIndex];
    if (block?.type !== 'task') {
      return;
    }
    const itemIndex = block.items.findIndex((item) => item.id === itemId);
    const items = block.items.filter((item) => item.id !== itemId);

    if (items.length === 0) {
      const result = removeBlockAt(current, blockIndex);
      commit(result.blocks);
      pendingFocus.current = { kind: 'text', id: result.focusId };
      return;
    }

    commit(current.map((entry) => (entry === block ? { ...block, items } : entry)));
    if (focusTarget === 'after') {
      const following = current[blockIndex + 1];
      if (following?.type === 'text') {
        pendingFocus.current = { kind: 'text', id: following.id };
      }
      return;
    }
    const target = items[Math.max(0, itemIndex - 1)];
    pendingFocus.current = { kind: 'task', blockId, itemId: target.id };
  }

  function changeText(blockId: string, text: string) {
    const existing = blocksRef.current.find((block) => block.id === blockId);
    if (existing?.type === 'text' && existing.text === text) {
      return;
    }
    commit(
      blocksRef.current.map((block) =>
        block.type === 'text' && block.id === blockId ? { ...block, text } : block,
      ),
    );
  }

  return (
    <View style={styles.root}>
      {blocks.map((block, blockIndex) => {
        if (block.type === 'text') {
          const isLast = blockIndex === blocks.length - 1;
          return (
            <TextBlock
              key={block.id}
              block={block}
              isLast={isLast}
              showPlaceholder={blocks.length === 1}
              register={(instance) => {
                textInputs.current[block.id] = instance;
              }}
              onChange={(value) => changeText(block.id, value)}
              onFocus={() => {
                focusRef.current = { kind: 'text', id: block.id };
              }}
            />
          );
        }
        return (
          <View key={block.id}>
            {block.items.map((item) => (
              <View key={item.id} style={styles.row}>
                <Touchable
                  style={styles.hit}
                  onPress={() => {
                    haptics.tap();
                    updateItem(block.id, item.id, { checked: !item.checked });
                  }}
                  accessibilityLabel={item.checked ? 'Mark as not done' : 'Mark as done'}
                >
                  <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                    {item.checked ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                </Touchable>
                <TextInput
                  ref={(instance) => {
                    taskInputs.current[item.id] = instance;
                  }}
                  value={item.text}
                  onChangeText={(text) => updateItem(block.id, item.id, { text })}
                  onFocus={() => {
                    focusRef.current = { kind: 'task', blockId: block.id, itemId: item.id };
                  }}
                  onSubmitEditing={() => submitItem(block.id, item.id)}
                  onKeyPress={(event) => {
                    if (event.nativeEvent.key === 'Backspace' && item.text.length === 0) {
                      removeItem(block.id, item.id, 'before');
                    }
                  }}
                  blurOnSubmit={false}
                  returnKeyType="next"
                  placeholder="List item"
                  placeholderTextColor={colors.textFaint}
                  cursorColor={colors.accent}
                  selectionColor={colors.accentSoft}
                  style={[styles.input, item.checked && styles.inputChecked]}
                />
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

type TextBlockProps = {
  block: Extract<Block, { type: 'text' }>;
  isLast: boolean;
  showPlaceholder: boolean;
  register: (instance: EnrichedMarkdownTextInputInstance | null) => void;
  onChange: (value: string) => void;
  onFocus: () => void;
};

function TextBlock({
  block,
  isLast,
  showPlaceholder,
  register,
  onChange,
  onFocus,
}: TextBlockProps) {
  const inputRef = useRef<EnrichedMarkdownTextInputInstance | null>(null);
  const [initialText] = useState(block.text);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.setValue(initialText));
    return () => cancelAnimationFrame(frame);
  }, [initialText]);

  useEffect(() => {
    register(inputRef.current);
    return () => register(null);
  });

  return (
    <EnrichedMarkdownTextInput
      ref={inputRef}
      defaultValue={block.text}
      onChangeMarkdown={onChange}
      onFocus={onFocus}
      markdownShortcuts
      scrollEnabled={false}
      markdownStyle={editorStyle}
      placeholder={showPlaceholder ? 'Write the note' : undefined}
      placeholderTextColor={colors.textFaint}
      cursorColor={colors.accent}
      selectionColor={colors.accentSoft}
      style={[styles.text, isLast ? styles.textLast : styles.textMiddle]}
    />
  );
}

const editorStyle = {
  h1: { color: '#FFFFFF' },
  h2: { color: '#FFFFFF' },
  h3: { color: '#FFFFFF' },
  h4: { color: '#FFFFFF' },
  h5: { color: '#FFFFFF' },
  h6: { color: '#FFFFFF' },
  strong: { color: '#FFFFFF' },
  link: { color: colors.accentSoft },
};
