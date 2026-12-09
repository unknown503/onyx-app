import { Text, View } from 'react-native';

import { displayTitle, formatWhen, previewText } from '@/utils/format';
import { colors } from '@/utils/theme';
import type { NoteListItem } from '@/types';
import { Touchable } from '@/components/Touchable/Touchable';
import { styles } from './styles';

export type NoteRowProps = {
  note: NoteListItem;
  onPress: () => void;
  onLongPress?: () => void;
  selectMode?: boolean;
  selected?: boolean;
};

export function NoteRow({ note, onPress, onLongPress, selectMode = false, selected = false }: NoteRowProps) {
  const tint = note.folderColor ?? colors.line;

  return (
    <Touchable onPress={onPress} onLongPress={onLongPress} style={[styles.card, selectMode && styles.cardSelect, selected && styles.cardSelected]}>
      <View style={[styles.stripe, { backgroundColor: tint }]} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {displayTitle(note.title)}
          </Text>
          {note.pinned ? <Text style={styles.pin}>Pinned</Text> : null}
        </View>
        <Text style={styles.preview} numberOfLines={1}>
          {previewText(note.body)}
        </Text>
        <View style={styles.meta}>
          <Text style={[styles.folder, { color: note.folderColor ?? colors.textFaint }]}>
            {note.folderName ?? 'Uncategorized'}
          </Text>
          <Text style={styles.when}>{formatWhen(note.updatedAt)}</Text>
        </View>
      </View>
    </Touchable>
  );
}
