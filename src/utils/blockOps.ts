import { type Block, newTaskItem, newTextBlock } from './blocks';

export type Focus = { kind: 'text'; id: string } | { kind: 'task'; blockId: string; itemId: string };
export type LineSelection = { startLine: number; endLine: number; collapsed: boolean };
export type BlockEdit = { blocks: Block[]; focus?: Focus } | null;

const LIST_PREFIX = /^\s*(?:[-*+] |\d+\. )/;

function lastTextBlockId(blocks: Block[]): string {
  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    if (blocks[index].type === 'text') {
      return blocks[index].id;
    }
  }
  return blocks[0].id;
}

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

export function appendTask(blocks: Block[], focus: Focus | null): BlockEdit {
  const afterId = focus?.kind === 'text' ? focus.id : lastTextBlockId(blocks);
  const index = blocks.findIndex((block) => block.id === afterId);
  const item = newTaskItem();
  const taskBlock: Block = { id: `${item.id}-block`, type: 'task', items: [item] };
  const next = [...blocks];
  next.splice(index + 1, 0, taskBlock);
  return { blocks: next, focus: { kind: 'task', blockId: taskBlock.id, itemId: item.id } };
}

export function removeChecklist(blocks: Block[], blockId: string): BlockEdit {
  const blockIndex = blocks.findIndex((block) => block.id === blockId);
  const block = blocks[blockIndex];
  if (block?.type !== 'task') {
    return null;
  }
  const before = blocks[blockIndex - 1];
  const after = blocks[blockIndex + 1];
  const parts = [
    before?.type === 'text' ? before.text : '',
    block.items.map((item) => item.text).join('\n'),
    after?.type === 'text' ? after.text : '',
  ];
  const merged = newTextBlock(parts.filter(Boolean).join('\n'));
  const from = before?.type === 'text' ? blockIndex - 1 : blockIndex;
  const to = after?.type === 'text' ? blockIndex + 1 : blockIndex;
  const next = [...blocks];
  next.splice(from, to - from + 1, merged);
  return { blocks: next, focus: { kind: 'text', id: merged.id } };
}

export function convertLinesToTasks(
  blocks: Block[],
  blockId: string,
  selection: LineSelection,
): BlockEdit {
  const blockIndex = blocks.findIndex((block) => block.id === blockId);
  const block = blocks[blockIndex];
  if (block?.type !== 'text') {
    return null;
  }
  const lines = block.text.split('\n');
  const startLine = Math.min(selection.startLine, lines.length - 1);
  const endLine = Math.min(selection.endLine, lines.length - 1);
  const items = lines
    .slice(startLine, endLine + 1)
    .map((line) => line.replace(LIST_PREFIX, '').trim())
    .filter((line) => line.length > 0)
    .map((line) => newTaskItem(line));
  if (items.length === 0) {
    if (!selection.collapsed) {
      return null;
    }
    items.push(newTaskItem());
  }
  const before = lines.slice(0, startLine).join('\n');
  const after = lines.slice(endLine + 1).join('\n');
  const taskBlock: Block = { id: `${items[0].id}-block`, type: 'task', items };
  const replacement: Block[] = [
    ...(before ? [newTextBlock(before)] : []),
    taskBlock,
    ...(after ? [newTextBlock(after)] : []),
  ];
  const next = [...blocks];
  next.splice(blockIndex, 1, ...replacement);
  return {
    blocks: next,
    focus: { kind: 'task', blockId: taskBlock.id, itemId: items[items.length - 1].id },
  };
}

export function updateItem(
  blocks: Block[],
  blockId: string,
  itemId: string,
  patch: { text?: string; checked?: boolean },
): BlockEdit {
  return {
    blocks: blocks.map((block) =>
      block.type === 'task' && block.id === blockId
        ? {
            ...block,
            items: block.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
          }
        : block,
    ),
  };
}

export function changeText(blocks: Block[], blockId: string, text: string): BlockEdit {
  const existing = blocks.find((block) => block.id === blockId);
  if (existing?.type === 'text' && existing.text === text) {
    return null;
  }
  return {
    blocks: blocks.map((block) =>
      block.type === 'text' && block.id === blockId ? { ...block, text } : block,
    ),
  };
}

export function submitItem(blocks: Block[], blockId: string, itemId: string): BlockEdit {
  const block = blocks.find((entry) => entry.id === blockId);
  if (block?.type !== 'task') {
    return null;
  }
  const itemIndex = block.items.findIndex((item) => item.id === itemId);
  const isLast = itemIndex === block.items.length - 1;
  if (block.items[itemIndex].text.length === 0 && isLast) {
    return removeItem(blocks, blockId, itemId, 'after');
  }
  const created = newTaskItem();
  const items = [...block.items];
  items.splice(itemIndex + 1, 0, created);
  return {
    blocks: blocks.map((entry) => (entry === block ? { ...block, items } : entry)),
    focus: { kind: 'task', blockId, itemId: created.id },
  };
}

export function removeItem(
  blocks: Block[],
  blockId: string,
  itemId: string,
  focusTarget: 'before' | 'after',
): BlockEdit {
  const blockIndex = blocks.findIndex((block) => block.id === blockId);
  const block = blocks[blockIndex];
  if (block?.type !== 'task') {
    return null;
  }
  const itemIndex = block.items.findIndex((item) => item.id === itemId);
  const items = block.items.filter((item) => item.id !== itemId);

  if (items.length === 0) {
    const result = removeBlockAt(blocks, blockIndex);
    return { blocks: result.blocks, focus: { kind: 'text', id: result.focusId } };
  }

  const next = blocks.map((entry) => (entry === block ? { ...block, items } : entry));
  if (focusTarget === 'after') {
    const following = blocks[blockIndex + 1];
    return {
      blocks: next,
      focus: following?.type === 'text' ? { kind: 'text', id: following.id } : undefined,
    };
  }
  const target = items[Math.max(0, itemIndex - 1)];
  return { blocks: next, focus: { kind: 'task', blockId, itemId: target.id } };
}
