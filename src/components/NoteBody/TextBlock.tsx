import { memo, useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import {
  EnrichedMarkdownTextInput,
  type EnrichedMarkdownTextInputInstance,
  type HeadingLevel,
} from 'react-native-enriched-markdown';

import type { LineSelection } from '@/utils/blockOps';
import type { Block } from '@/utils/blocks';
import { moveHeadingDown } from '@/utils/headings';
import { linkAt, toOpenableUrl } from '@/utils/links';
import { Touchable } from '@/components/Touchable/Touchable';
import { colors } from '@/utils/theme';
import { styles } from './styles';

export type TextBlockProps = {
  block: Extract<Block, { type: 'text' }>;
  isLast: boolean;
  showPlaceholder: boolean;
  register: (id: string, instance: EnrichedMarkdownTextInputInstance | null) => void;
  onChange: (id: string, value: string) => void;
  onFocus: (id: string) => void;
  onSelect: (id: string, selection: LineSelection) => void;
  onPlainLength: (id: string, length: number) => void;
  onCaret: (windowY: number, height: number) => void;
  onBackspaceStart: (id: string) => void;
};

const CARET_SETTLE_MS = 100;

// The Android parser re-inserts blank lines around headings it loads, so
// headings are loaded as plain lines and styled afterwards.
function planLoad(markdown: string): { text: string; headings: { line: number; level: HeadingLevel }[] } {
  const headings: { line: number; level: HeadingLevel }[] = [];
  const lines: string[] = [];
  const source = markdown.split('\n');
  source.forEach((line, index) => {
    const match = /^(#{1,6}) (.+)$/.exec(line);
    if (!match) {
      lines.push(line);
      return;
    }
    headings.push({ line: lines.length, level: match[1].length as HeadingLevel });
    lines.push(match[2]);
    const next = source[index + 1];
    if (next !== undefined && next.trim() !== '') lines.push('');
  });
  const text = lines.join('\n');
  return { text, headings };
}
const BURST_MS = 150;
const LIST_PREFIX = /^\s*(?:[-*+] |\d+\. )/;

export const TextBlock = memo(function TextBlock({
  block,
  isLast,
  showPlaceholder,
  register,
  onChange,
  onFocus,
  onSelect,
  onPlainLength,
  onCaret,
  onBackspaceStart,
}: TextBlockProps) {
  const inputRef = useRef<EnrichedMarkdownTextInputInstance | null>(null);
  const [load] = useState(() => planLoad(block.text));
  const plainRef = useRef(block.text);
  const markdownRef = useRef(block.text);
  const caretRef = useRef({ start: 0, end: 0 });
  const fixingRef = useRef(false);
  const loadingRef = useRef(load.headings.length > 0);
  const burstBaseRef = useRef(block.text);
  const lastChangeRef = useRef(0);
  const lastRectRef = useRef<{ x: number; y: number; height: number } | null>(null);
  const linkRef = useRef<string | null>(null);
  const [link, setLink] = useState<{ url: string; x: number; y: number } | null>(null);

  function syncLink(url: string | null) {
    linkRef.current = url;
    const rect = lastRectRef.current;
    setLink(url && rect ? { url, x: rect.x, y: rect.y } : null);
  }

  function handleMarkdown(markdown: string) {
    const previous = markdownRef.current;
    const now = Date.now();
    if (now - lastChangeRef.current > BURST_MS) {
      burstBaseRef.current = previous;
    }
    lastChangeRef.current = now;
    markdownRef.current = markdown;
    if (loadingRef.current) return;
    onChange(block.id, markdown);
    const moved =
      moveHeadingDown(burstBaseRef.current, markdown) ?? moveHeadingDown(previous, markdown);
    if (!moved || fixingRef.current) return;
    const plainLines = plainRef.current.split('\n');
    const emptyLineStart = plainLines
      .slice(0, moved.line - 1)
      .reduce((sum, line) => sum + line.length + 1, 0);
    const input = inputRef.current;
    if (!input) return;
    fixingRef.current = true;
    input.setSelection(emptyLineStart, emptyLineStart);
    input.toggleHeading(moved.level as HeadingLevel);
    input.setSelection(emptyLineStart + 1, emptyLineStart + 1);
    input.toggleHeading(moved.level as HeadingLevel);
    setTimeout(() => {
      fixingRef.current = false;
      if (lastRectRef.current) reportCaret(lastRectRef.current);
    }, CARET_SETTLE_MS);
  }

  function reportCaret(rect: { y: number; height: number }) {
    inputRef.current?.measureInWindow((_x, y) => onCaret(y + rect.y, rect.height));
  }

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      if (load.text) inputRef.current?.setValue(load.text);
      if (load.headings.length === 0) return;
      const applyHeadings = () => {
        const input = inputRef.current;
        const plainLines = load.text.split('\n').map((line) => line.replace(LIST_PREFIX, ''));
        const offsets = load.headings.map(({ line, level }) => ({
          offset: plainLines.slice(0, line).reduce((sum, text) => sum + text.length + 1, 0),
          level,
        }));
        if (input) {
          for (const { offset, level } of offsets) {
            input.setSelection(offset, offset);
            input.toggleHeading(level);
          }
          input.setSelection(0, 0);
        }
        setTimeout(() => {
          loadingRef.current = false;
        }, CARET_SETTLE_MS);
      };
      frame = requestAnimationFrame(applyHeadings);
    });
    return () => cancelAnimationFrame(frame);
  }, [load]);

  useEffect(() => {
    register(block.id, inputRef.current);
    return () => register(block.id, null);
  });

  return (
    <View style={isLast ? styles.textLastWrap : undefined}>
      <EnrichedMarkdownTextInput
        ref={inputRef}
        defaultValue={load.text}
        onChangeText={(text) => {
          plainRef.current = text;
          onPlainLength(block.id, text.length);
        }}
        onChangeMarkdown={handleMarkdown}
        onCaretRectChange={(rect) => {
          lastRectRef.current = rect;
          if (linkRef.current) syncLink(linkRef.current);
          if (!fixingRef.current && !loadingRef.current) reportCaret(rect);
        }}
        onKeyPress={(event) => {
          const { start, end } = caretRef.current;
          if (event.nativeEvent.key === 'Backspace' && start === 0 && end === 0) {
            onBackspaceStart(block.id);
          }
        }}
        onChangeSelection={({ start, end }) => {
          caretRef.current = { start, end };
          syncLink(start === end ? linkAt(markdownRef.current, start) : null);
          const plain = plainRef.current;
          const lineAt = (offset: number) => plain.slice(0, offset).split('\n').length - 1;
          const endsOnBreak = end > start && plain[end - 1] === '\n';
          onSelect(block.id, {
            startLine: lineAt(start),
            endLine: lineAt(endsOnBreak ? end - 1 : end),
            collapsed: start === end,
          });
        }}
        onFocus={() => onFocus(block.id)}
        markdownShortcuts
        scrollEnabled={false}
        markdownStyle={editorStyle}
        placeholder={showPlaceholder ? 'Write the note' : undefined}
        placeholderTextColor={colors.textFaint}
        cursorColor={colors.accent}
        selectionColor={colors.accentSoft}
        style={[styles.text, isLast ? styles.textLast : styles.textMiddle]}
      />
      {link ? (
        <Touchable
          style={[styles.linkPill, { top: link.y - 38, left: Math.max(0, link.x - 40) }]}
          onPress={() => void Linking.openURL(toOpenableUrl(link.url))}
        >
          <Text style={styles.linkPillLabel}>Open</Text>
        </Touchable>
      ) : null}
    </View>
  );
});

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
