const HEADING_PREFIX = /^#{1,6} /;
const LIST_PREFIX = /^\s*(?:[-*+] |\d+\. )/;
const INLINE = /\[([^\]]*)\]\(([^)\s]+)\)|(https?:\/\/[^\s)]+|www\.[^\s)]+)|\*\*|~~|\*/g;

export function linkAt(markdown: string, caret: number): string | null {
  let lineStart = 0;
  for (const raw of markdown.split('\n')) {
    const line = raw.replace(HEADING_PREFIX, '').replace(LIST_PREFIX, '');
    let plain = '';
    let found: string | null = null;
    let last = 0;
    for (const match of line.matchAll(INLINE)) {
      plain += line.slice(last, match.index);
      last = match.index + match[0].length;
      const start = lineStart + plain.length;
      if (match[2] !== undefined) {
        plain += match[1];
        if (caret >= start && caret <= start + match[1].length) found = match[2];
      } else if (match[3] !== undefined) {
        plain += match[3];
        if (caret >= start && caret <= start + match[3].length) found = match[3];
      }
    }
    plain += line.slice(last);
    if (found) return found;
    if (caret <= lineStart + plain.length) return null;
    lineStart += plain.length + 1;
  }
  return null;
}

export function toOpenableUrl(url: string): string {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
}
