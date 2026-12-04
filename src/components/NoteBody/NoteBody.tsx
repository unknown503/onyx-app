import {
  type ComponentRef,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { TextInput, View } from 'react-native';
import { type EnrichedMarkdownTextInputInstance } from 'react-native-enriched-markdown';

import {
  appendTask,
  type BlockEdit,
  changeText,
  convertLinesToTasks,
  type Focus,
  type LineSelection,
  removeChecklist,
  removeItem,
  submitItem,
  updateItem,
} from '../../utils/blockOps';
import {
  approxPlainLength,
  type Block,
  normalizeBlocks, parseBlocks, serializeBlocks } from '../../utils/blocks';
import { haptics } from '../../utils/haptics';
import { styles } from './styles';
import { TaskRow } from './TaskRow';
import { TextBlock } from './TextBlock';

export type NoteBodyHandle = {
  format: (run: (input: EnrichedMarkdownTextInputInstance) => void) => void;
  addTask: () => void;
  focusStart: () => void;
  focusEnd: () => void;
};

type NoteBodyProps = {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  onCaretMove?: (windowY: number, height: number) => void;
  ref?: Ref<NoteBodyHandle>;
};

export function NoteBody({ initialMarkdown, onChange, onCaretMove, ref }: NoteBodyProps) {
  const [blocks, setBlocks] = useState(() => parseBlocks(initialMarkdown));
  const blocksRef = useRef(blocks);
  const focusRef = useRef<Focus | null>(null);
  const selectionRef = useRef<(LineSelection & { id: string }) | null>(null);
  const pendingFocus = useRef<Focus | null>(null);
  const plainLengths = useRef<Record<string, number>>({});
  const textInputs = useRef<Record<string, EnrichedMarkdownTextInputInstance | null>>({});
  const taskInputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({});

  function commit(next: Block[]) {
    const normalized = normalizeBlocks(next);
    blocksRef.current = normalized;
    setBlocks(normalized);
    onChange(serializeBlocks(normalized));
  }

  function apply(edit: BlockEdit) {
    if (!edit) {
      return;
    }
    commit(edit.blocks);
    if (edit.focus) {
      pendingFocus.current = edit.focus;
    }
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

  function addTask() {
    haptics.tap();
    const focus = focusRef.current;

    if (focus?.kind === 'task') {
      focusRef.current = null;
      apply(removeChecklist(blocksRef.current, focus.blockId));
      return;
    }

    const selection = selectionRef.current;
    if (focus?.kind === 'text' && selection?.id === focus.id) {
      const converted = convertLinesToTasks(blocksRef.current, focus.id, selection);
      if (converted) {
        selectionRef.current = null;
        apply(converted);
        return;
      }
    }

    apply(appendTask(blocksRef.current, focus));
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
    focusEnd: () => {
      const last = blocksRef.current[blocksRef.current.length - 1];
      if (last?.type !== 'text') {
        return;
      }
      const input = textInputs.current[last.id];
      const length = plainLengths.current[last.id] ?? approxPlainLength(last.text);
      input?.focus();
      input?.setSelection(length, length);
    },
    focusStart: () => {
      const first = blocksRef.current[0];
      if (first?.type === 'text') {
        const input = textInputs.current[first.id];
        input?.focus();
        input?.setSelection(0, 0);
      } else if (first) {
        taskInputs.current[first.items[0].id]?.focus();
      }
    },
  }));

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
              onChange={(value) => apply(changeText(blocksRef.current, block.id, value))}
              onFocus={() => {
                focusRef.current = { kind: 'text', id: block.id };
              }}
              onPlainLength={(length) => {
                plainLengths.current[block.id] = length;
              }}
              onCaret={(windowY, height) => onCaretMove?.(windowY, height)}
              onSelect={(selection) => {
                selectionRef.current = { ...selection, id: block.id };
              }}
            />
          );
        }
        return (
          <View key={block.id}>
            {block.items.map((item) => (
              <TaskRow
                key={item.id}
                item={item}
                register={(instance) => {
                  taskInputs.current[item.id] = instance;
                }}
                onToggle={() => {
                  haptics.tap();
                  apply(updateItem(blocksRef.current, block.id, item.id, { checked: !item.checked }));
                }}
                onChangeText={(text) =>
                  apply(updateItem(blocksRef.current, block.id, item.id, { text }))
                }
                onFocus={() => {
                  focusRef.current = { kind: 'task', blockId: block.id, itemId: item.id };
                }}
                onSubmit={() => apply(submitItem(blocksRef.current, block.id, item.id))}
                onBackspaceEmpty={() =>
                  apply(removeItem(blocksRef.current, block.id, item.id, 'before'))
                }
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}
