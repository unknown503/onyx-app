const HEADING_LINE = /^(#{1,6}) (.+)$/;
const EMPTY_HEADING_LINE = /^(?:#{1,6})?\s*$/;

export function moveHeadingDown(
  previous: string,
  next: string,
): { markdown: string; line: number; level: number } | null {
  const before = previous.split('\n');
  const after = next.split('\n');
  if (after.length !== before.length + 1) {
    return null;
  }
  let line = 0;
  while (line < before.length && before[line] === after[line]) {
    line += 1;
  }
  const heading = HEADING_LINE.exec(before[line] ?? '');
  if (!heading || !EMPTY_HEADING_LINE.test(after[line]) || after[line + 1] !== heading[2]) {
    return null;
  }
  const tail = after.slice(line + 2);
  if (tail.join('\n') !== before.slice(line + 1).join('\n')) {
    return null;
  }
  const lines = [...after.slice(0, line), '', `${heading[1]} ${heading[2]}`, ...tail];
  return { markdown: lines.join('\n'), line: line + 1, level: heading[1].length };
}
