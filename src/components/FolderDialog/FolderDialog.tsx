import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Text, TextInput, View } from 'react-native';

import { colors, folderPalette } from '@/utils/theme';
import { Touchable } from '@/components/Touchable/Touchable';
import { DialogModal } from '@/components/DialogModal/DialogModal';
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
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 120);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View>
      <Text style={styles.title}>{title}</Text>
      <TextInput
        ref={inputRef}
        value={name}
        onChangeText={setName}
        placeholder="Folder name"
        placeholderTextColor={colors.textFaint}
        style={styles.input}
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
            <Touchable
              key={swatch}
              onPress={() => setColor(swatch)}
              style={[styles.swatch, { backgroundColor: swatch }, selected && styles.swatchSelected]}
            />
          );
        })}
      </View>
      <View style={styles.actions}>
        <Touchable onPress={() => { Keyboard.dismiss(); onClose(); }} style={styles.secondary}>
          <Text style={styles.secondaryLabel}>Cancel</Text>
        </Touchable>
        <Touchable
          onPress={() => {
            if (name.trim().length === 0) {
              return;
            }
            onSave(name.trim(), color);
          }}
          style={styles.primary}
        >
          <Text style={styles.primaryLabel}>Save</Text>
        </Touchable>
      </View>
    </View>
  );
}
