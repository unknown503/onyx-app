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
  return normalizeBlocks(blocks);
}

export function serializeBlocks(blocks: Block[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    if (block.type === 'text') {
      if (block.text.length > 0) {
        parts.push(block.text);
      }
      continue;
    }
    for (const item of block.items) {
      parts.push(`- [${item.checked ? 'x' : ' '}] ${item.text}`);
    }
  }
  return parts.join('\n');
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
