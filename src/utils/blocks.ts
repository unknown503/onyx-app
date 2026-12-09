export type TaskItem = { id: string; checked: boolean; text: string };

export type Block =
  { id: string; type: 'text'; text: string } | { id: string; type: 'task'; items: TaskItem[] };

let counter = 0;

export function newId(): string {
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

export function serializeBlocks(blocks: Block[]): string {
  const trimmed = blocks.some((block) => block.type === 'task')
    ? trimAroundTasks(blocks.filter((block) => block.type === 'task' || block.text.trim() !== ''))
    : blocks;
  let result = '';
  let previous: Block | undefined;
  for (const block of trimmed) {
    const part =
      block.type === 'text'
        ? block.text
        : block.items.map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`).join('\n');
    if (part.length === 0) {
      continue;
    }
    if (previous) {
      result += previous.type !== block.type ? '\n\n' : '\n';
    }
    result += part;
    previous = block;
  }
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
