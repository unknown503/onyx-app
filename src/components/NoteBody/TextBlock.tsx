import { useEffect, useRef, useState } from 'react';
import {
  EnrichedMarkdownTextInput,
  type EnrichedMarkdownTextInputInstance,
} from 'react-native-enriched-markdown';

import type { Block } from '../../utils/blocks';
import { colors } from '../../utils/theme';
import { styles } from './styles';

export type TextBlockProps = {
  block: Extract<Block, { type: 'text' }>;
  isLast: boolean;
  showPlaceholder: boolean;
  register: (instance: EnrichedMarkdownTextInputInstance | null) => void;
  onChange: (value: string) => void;
  onFocus: () => void;
};

export function TextBlock({
  block,
  isLast,
  showPlaceholder,
  register,
  onChange,
  onFocus,
}: TextBlockProps) {
  const inputRef = useRef<EnrichedMarkdownTextInputInstance | null>(null);
  const [initialText] = useState(block.text);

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
      onChangeMarkdown={onChange}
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
