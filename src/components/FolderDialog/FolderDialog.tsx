import { useState } from 'react';
import { Keyboard, Pressable, Text, TextInput, View } from 'react-native';

import { colors, folderPalette } from '../../theme';
import { DialogModal } from '../DialogModal/DialogModal';
import { styles } from './styles';

export type FolderDialogProps = {
  visible: boolean;
  title: string;
  initialName: string;
  initialColor: string;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
};

type FolderDialogBodyProps = Omit<FolderDialogProps, 'visible'>;

export function FolderDialog({
  visible,
  title,
  initialName,
  initialColor,
  onClose,
  onSave,
}: FolderDialogProps) {
  return (
    <DialogModal visible={visible} onClose={onClose}>
      <FolderDialogBody
        key={`${title}-${initialName}-${initialColor}-${visible}`}
        title={title}
        initialName={initialName}
        initialColor={initialColor}
        onClose={onClose}
        onSave={onSave}
      />
    </DialogModal>
  );
}

function FolderDialogBody({
  title,
  initialName,
  initialColor,
  onClose,
  onSave,
}: FolderDialogBodyProps) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);

  return (
    <View>
      <Text style={styles.title}>{title}</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Folder name"
        placeholderTextColor={colors.textFaint}
        style={styles.input}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => {
          if (name.trim().length > 0) {
            onSave(name.trim(), color);
          }
        }}
      />
      <View style={styles.colors}>
        {folderPalette.map((swatch) => {
          const selected = swatch === color;
          return (
            <Pressable
              key={swatch}
              onPress={() => setColor(swatch)}
              style={[styles.swatch, { backgroundColor: swatch }, selected && styles.swatchSelected]}
            />
          );
        })}
      </View>
      <View style={styles.actions}>
        <Pressable onPress={() => { Keyboard.dismiss(); onClose(); }} style={styles.secondary}>
          <Text style={styles.secondaryLabel}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            if (name.trim().length === 0) {
              return;
            }
            onSave(name.trim(), color);
          }}
          style={styles.primary}
        >
          <Text style={styles.primaryLabel}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}
