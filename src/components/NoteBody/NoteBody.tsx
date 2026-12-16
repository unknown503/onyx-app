import {
  type ComponentRef,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { TextInput, View } from 'react-native';
import { type EnrichedMarkdownTextInputInstance } from 'react-native-enriched-markdown';

import {
  appendTask,
  backspaceFromText,
  type BlockEdit,
  changeText,
  convertLinesToTasks,
  type Focus,
  itemToText,
  type LineSelection,
  removeChecklist,
  removeItem,
  submitItem,
  updateItem,
} from '@/utils/blockOps';
import {
  approxPlainLength,
  type Block,
  normalizeBlocks,
  parseBlocks,
  serializeBlocks,
} from '@/utils/blocks';
import { useProgressiveRows } from '@/hooks/useProgressiveRows';
import { haptics } from '@/utils/haptics';
import { styles } from './styles';
import { TaskRow } from './TaskRow';
import { TextBlock } from './TextBlock';

const KEYBOARD_RESTORE_MS = 150;

function hasText(block: Block | undefined): boolean {
  return block?.type === 'text' && block.text.trim() !== '';
}

export type NoteBodyHandle = {
  format: (run: (input: EnrichedMarkdownTextInputInstance) => void) => void;
  addTask: () => void;
  focusStart: () => void;
  focusEnd: () => void;
};

type NoteBodyProps = {
  initialMarkdown: string;
  onChange: (markdown: string) => void;
  onCaretMove?: (windowY: number, height: number, reveal: boolean) => void;
  ref?: Ref<NoteBodyHandle>;
};

export function NoteBody({ initialMarkdown, onChange, onCaretMove, ref }: NoteBodyProps) {
  const [blocks, setBlocks] = useState(() => parseBlocks(initialMarkdown));
  const blocksRef = useRef(blocks);
  const focusRef = useRef<Focus | null>(null);
  const selectionRef = useRef<(LineSelection & { id: string }) | null>(null);
  const pendingFocus = useRef<Focus | null>(null);
  const submitTarget = useRef<{ blockId: string; itemId: string } | null>(null);
  const plainLengths = useRef<Record<string, number>>({});
  const textInputs = useRef<Record<string, EnrichedMarkdownTextInputInstance | null>>({});
  const taskInputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({});

  const onChangeRef = useRef(onChange);
  const onCaretMoveRef = useRef(onCaretMove);
  useEffect(() => {
    onChangeRef.current = onChange;
    onCaretMoveRef.current = onCaretMove;
  });

  const commit = useCallback((next: Block[]) => {
    const normalized = normalizeBlocks(next);
    blocksRef.current = normalized;
    setBlocks(normalized);
    onChangeRef.current(serializeBlocks(normalized));
  }, []);

  const focusTarget = useCallback((target: Focus, placeCaret = true): boolean => {
    if (target.kind === 'text') {
      const input = textInputs.current[target.id];
      if (!input) {
        return false;
      }
      input.focus();
      if (placeCaret && target.caret) {
        const block = blocksRef.current.find((entry) => entry.id === target.id);
        const end = plainLengths.current[target.id] ?? approxPlainLength(block?.type === 'text' ? block.text : '');
        const position = target.caret === 'end' ? end : 0;
        input.setSelection(position, position);
      }
      return true;
    }
    const input = taskInputs.current[target.itemId];
    if (!input) {
      return false;
    }
    input.focus();
    if (placeCaret && target.caret) {
      const block = blocksRef.current.find((entry) => entry.id === target.blockId);
      const item = block?.type === 'task' ? block.items.find((entry) => entry.id === target.itemId) : undefined;
      const position = target.caret === 'end' ? (item?.text.length ?? 0) : 0;
      input.setSelection(position, position);
    }
    return true;
  }, []);

  const apply = useCallback((edit: BlockEdit) => {
    if (!edit) {
      return;
    }
    if (edit.blocks === blocksRef.current) {
      const target = edit.focus;
      if (target) {
        requestAnimationFrame(() => focusTarget(target));
      }
      return;
    }
    const focused = edit.focus ? focusTarget(edit.focus) : false;
    commit(edit.blocks);
    const target = edit.focus;
    if (!target) {
      return;
    }
    if (focused) {
      setTimeout(() => focusTarget(target, false), KEYBOARD_RESTORE_MS);
    } else {
      pendingFocus.current = target;
    }
  }, [commit, focusTarget]);

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) {
      return;
    }
    pendingFocus.current = null;
    requestAnimationFrame(() => focusTarget(target));
    const restore = setTimeout(() => focusTarget(target, false), KEYBOARD_RESTORE_MS);
    return () => clearTimeout(restore);
  }, [blocks, focusTarget]);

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

  const { rowBudget, rowStarts } = useProgressiveRows(blocks);

  const registerText = useCallback((id: string, instance: EnrichedMarkdownTextInputInstance | null) => {
    textInputs.current[id] = instance;
  }, []);
  const registerTask = useCallback((id: string, instance: ComponentRef<typeof TextInput> | null) => {
    taskInputs.current[id] = instance;
  }, []);
  const changeTextBlock = useCallback(
    (id: string, value: string) => apply(changeText(blocksRef.current, id, value)),
    [apply],
  );
  const focusText = useCallback((id: string) => {
    focusRef.current = { kind: 'text', id };
  }, []);
  const setPlainLength = useCallback((id: string, length: number) => {
    plainLengths.current[id] = length;
  }, []);
  const caretFromText = useCallback(
    (windowY: number, height: number) => onCaretMoveRef.current?.(windowY, height, true),
    [],
  );
  const caretFromTask = useCallback(
    (windowY: number, height: number) => onCaretMoveRef.current?.(windowY, height, false),
    [],
  );
  const backspaceText = useCallback(
    (id: string) => apply(backspaceFromText(blocksRef.current, id)),
    [apply],
  );
  const selectText = useCallback((id: string, selection: LineSelection) => {
    selectionRef.current = { ...selection, id };
  }, []);
  const toggleItem = useCallback(
    (blockId: string, item: { id: string; checked: boolean }) => {
      haptics.tap();
      apply(updateItem(blocksRef.current, blockId, item.id, { checked: !item.checked }));
    },
    [apply],
  );
  const changeItem = useCallback(
    (blockId: string, itemId: string, text: string) =>
      apply(updateItem(blocksRef.current, blockId, itemId, { text })),
    [apply],
  );
  const focusItem = useCallback((blockId: string, itemId: string) => {
    focusRef.current = { kind: 'task', blockId, itemId };
    if (submitTarget.current?.itemId === itemId) {
      submitTarget.current = null;
    }
  }, []);
  const submit = useCallback(
    (blockId: string, itemId: string, caret: number) => {
      const target = submitTarget.current;
      const exists = (id: string) =>
        blocksRef.current.some(
          (block) => block.id === blockId && block.type === 'task' && block.items.some((item) => item.id === id),
        );
      const pending = target?.blockId === blockId && exists(target.itemId) ? target.itemId : null;
      const edit = pending
        ? submitItem(blocksRef.current, blockId, pending, 0)
        : submitItem(blocksRef.current, blockId, itemId, caret);
      submitTarget.current = edit?.focus?.kind === 'task' ? edit.focus : null;
      apply(edit);
    },
    [apply],
  );
  const backspaceItem = useCallback(
    (blockId: string, itemId: string) => apply(itemToText(blocksRef.current, blockId, itemId)),
    [apply],
  );
  const backspaceEmpty = useCallback(
    (blockId: string, itemId: string) =>
      apply(removeItem(blocksRef.current, blockId, itemId, 'before')),
    [apply],
  );

  return (
    <View style={styles.root}>
      {blocks.map((block, blockIndex) => {
        const remainingRows = rowBudget - rowStarts[blockIndex];
        if (remainingRows <= 0) {
          return null;
        }
        if (block.type === 'text') {
          return (
            <TextBlock
              key={block.id}
              block={block}
              isLast={blockIndex === blocks.length - 1}
              showPlaceholder={blocks.length === 1}
              register={registerText}
              onChange={changeTextBlock}
              onFocus={focusText}
              onPlainLength={setPlainLength}
              onCaret={caretFromText}
              onBackspaceStart={backspaceText}
              onSelect={selectText}
            />
          );
        }
        const visibleItems = block.items.slice(0, remainingRows);
        const hasTextBefore = hasText(blocks[blockIndex - 1]);
        const hasTextAfter = hasText(blocks[blockIndex + 1]);
        return (
          <View
            key={block.id}
            style={[hasTextBefore && styles.taskGapBefore, hasTextAfter && styles.taskGapAfter]}
          >
            {visibleItems.map((item) => (
              <TaskRow
                key={item.id}
                blockId={block.id}
                item={item}
                register={registerTask}
                onToggle={toggleItem}
                onChangeText={changeItem}
                onFocus={focusItem}
                onCaret={caretFromTask}
                onSubmit={submit}
                onBackspaceStart={backspaceItem}
                onBackspaceEmpty={backspaceEmpty}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}
