import { useEffect, useRef, useState } from 'react';
import {
  EnrichedMarkdownTextInput,
  type EnrichedMarkdownTextInputInstance,
} from 'react-native-enriched-markdown';

import type { LineSelection } from '../../utils/blockOps';
import type { Block } from '../../utils/blocks';
import { moveHeadingDown } from '../../utils/headings';
import { colors } from '../../utils/theme';
import { styles } from './styles';

export type TextBlockProps = {
  block: Extract<Block, { type: 'text' }>;
  isLast: boolean;
  showPlaceholder: boolean;
  register: (instance: EnrichedMarkdownTextInputInstance | null) => void;
  onChange: (value: string) => void;
  onFocus: () => void;
  onSelect: (selection: LineSelection) => void;
  onPlainLength: (length: number) => void;
  onCaret: (windowY: number, height: number) => void;
  onBackspaceStart: () => void;
};

export function TextBlock({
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
  const [initialText] = useState(block.text);
  const plainRef = useRef(block.text);
  const markdownRef = useRef(block.text);
  const caretRef = useRef({ start: 0, end: 0 });

  function handleMarkdown(markdown: string) {
    const previous = markdownRef.current;
    markdownRef.current = markdown;
    onChange(markdown);
    const moved = moveHeadingDown(previous, markdown);
    if (!moved) return;
    requestAnimationFrame(() => {
      const plainLines = plainRef.current.split('\n');
      const caret = plainLines.slice(0, moved.line).reduce((sum, line) => sum + line.length + 1, 0);
      markdownRef.current = moved.markdown;
      inputRef.current?.setValue(moved.markdown);
      onChange(moved.markdown);
      requestAnimationFrame(() => inputRef.current?.setSelection(caret, caret));
    });
  }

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
      onChangeText={(text) => {
        plainRef.current = text;
        onPlainLength(text.length);
      }}
      onChangeMarkdown={handleMarkdown}
      onCaretRectChange={(rect) => {
        inputRef.current?.measureInWindow((_x, y) => onCaret(y + rect.y, rect.height));
      }}
      onKeyPress={(event) => {
        const { start, end } = caretRef.current;
        if (event.nativeEvent.key === 'Backspace' && start === 0 && end === 0) {
          onBackspaceStart();
        }
      }}
      onChangeSelection={({ start, end }) => {
        caretRef.current = { start, end };
        const plain = plainRef.current;
        const lineAt = (offset: number) => plain.slice(0, offset).split('\n').length - 1;
        const endsOnBreak = end > start && plain[end - 1] === '\n';
        onSelect({
          startLine: lineAt(start),
          endLine: lineAt(endsOnBreak ? end - 1 : end),
          collapsed: start === end,
        });
      }}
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
