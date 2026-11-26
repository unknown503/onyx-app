import { Pressable, Text, View } from 'react-native';

import { displayTitle, formatWhen, previewText } from '../../format';
import { colors } from '../../theme';
import type { NoteListItem } from '../../types';
import { styles } from './styles';

export type NoteRowProps = {
  note: NoteListItem;
  onPress: () => void;
  onLongPress?: () => void;
};

export function NoteRow({ note, onPress, onLongPress }: NoteRowProps) {
  const tint = note.folderColor ?? colors.line;

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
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
    </Pressable>
  );
}
