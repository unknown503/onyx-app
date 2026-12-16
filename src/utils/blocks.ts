export type TaskItem = { id: string; checked: boolean; text: string };

export type Block =
  { id: string; type: 'text'; text: string } | { id: string; type: 'task'; items: TaskItem[] };

let counter = 0;

function newId(): string {
  counter += 1;
  return `b${counter}`;
}

const TASK_LINE = /^[-*+] \[([ xX])\](?: (.*))?$/;

export function newTextBlock(text = ''): Block {
  return { id: newId(), type: 'text', text };
}

export function newTaskItem(text = ''): TaskItem {
  return { id: newId(), checked: false, text };
}

export function normalizeBlocks(blocks: Block[]): Block[] {
  const result = blocks.length > 0 ? blocks : [newTextBlock()];
  return result[result.length - 1].type === 'task' ? [...result, newTextBlock()] : result;
}

function trimAroundTasks(blocks: Block[]): Block[] {
  return blocks.map((block, index) => {
    if (block.type !== 'text') {
      return block;
    }
    let text = block.text;
    if (blocks[index - 1]?.type === 'task') {
      text = text.replace(/^\n+/, '');
    }
    if (blocks[index + 1]?.type === 'task') {
      text = text.replace(/\n+$/, '');
    }
    return text === block.text ? block : { ...block, text };
  });
}

export function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  let textLines: string[] = [];

  const flushText = () => {
    if (textLines.length > 0) {
      blocks.push(newTextBlock(textLines.join('\n')));
      textLines = [];
    }
  };

  for (const line of markdown.split('\n')) {
    const match = TASK_LINE.exec(line);
    if (!match) {
      textLines.push(line);
      continue;
    }
    flushText();
    const item: TaskItem = {
      id: newId(),
      checked: match[1] !== ' ',
      text: match[2] ?? '',
    };
    const last = blocks[blocks.length - 1];
    if (last && last.type === 'task') {
      last.items.push(item);
    } else {
      blocks.push({ id: newId(), type: 'task', items: [item] });
    }
  }
  flushText();
  return normalizeBlocks(trimAroundTasks(blocks));
}

function isGapBetweenTasks(blocks: Block[], index: number): boolean {
  const block = blocks[index];
  return (
    block.type === 'text' &&
    block.text.trim() === '' &&
    blocks[index - 1]?.type === 'task' &&
    blocks[index + 1]?.type === 'task'
  );
}

export function serializeBlocks(blocks: Block[]): string {
  const hasTasks = blocks.some((block) => block.type === 'task');
  const kept = hasTasks
    ? blocks.filter(
        (block, index) =>
          block.type === 'task' || block.text.trim() !== '' || isGapBetweenTasks(blocks, index),
      )
    : blocks;
  const trimmed = hasTasks ? trimAroundTasks(kept) : kept;
  let result = '';
  let previous: Block | undefined;
  let gap = false;
  trimmed.forEach((block, index) => {
    if (hasTasks && isGapBetweenTasks(trimmed, index)) {
      gap = true;
      return;
    }
    const part =
      block.type === 'text'
        ? block.text
        : block.items.map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`).join('\n');
    if (part.length === 0) {
      return;
    }
    if (previous) {
      result += gap || previous.type !== block.type ? '\n\n' : '\n';
    }
    gap = false;
    result += part;
    previous = block;
  });
  return result;
}

export function approxPlainLength(markdown: string): number {
  return markdown
    .split('\n')
    .map((line) =>
      line
        .replace(/^(?:#{1,6} |[-*+] |\d+\. )/, '')
        .replace(/\*\*|__|~~|[*_`]/g, ''),
    )
    .join('\n').length;
}
