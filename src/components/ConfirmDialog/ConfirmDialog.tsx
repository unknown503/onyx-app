import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { DialogModal } from '@/components/DialogModal/DialogModal';
import { styles } from './styles';

export type DialogAction = {
  label: string;
  tone?: 'default' | 'accent' | 'danger';
  onPress: () => void;
};

export type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  actions: DialogAction[];
  onClose: () => void;
};

export function ConfirmDialog({ visible, title, message, actions, onClose }: ConfirmDialogProps) {
  const [shown, setShown] = useState({ title, message, actions });
  const key = [title, message, ...actions.map((action) => action.label)].join('\u0000');
  const [shownKey, setShownKey] = useState(key);

  if (visible && key !== shownKey) {
    setShownKey(key);
    setShown({ title, message, actions });
  }

  const content = visible ? { title, message, actions } : shown;
  const stacked = content.actions.length > 2;

  return (
    <DialogModal visible={visible} onClose={onClose}>
      <Text style={styles.title}>{content.title}</Text>
      {content.message ? <Text style={styles.message}>{content.message}</Text> : null}
      <View style={stacked ? styles.actionsStack : styles.actionsRow}>
        {content.actions.map((action) => {
          const tone = action.tone ?? 'default';
          return (
            <Pressable
              key={action.label}
              onPress={action.onPress}
              style={({ pressed }) => [
                styles.button,
                stacked && styles.buttonStack,
                tone === 'accent' && styles.buttonAccent,
                tone === 'danger' && styles.buttonDanger,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.label,
                  tone === 'accent' && styles.labelAccent,
                  tone === 'danger' && styles.labelDanger,
                ]}
              >
                {action.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </DialogModal>
  );
}
