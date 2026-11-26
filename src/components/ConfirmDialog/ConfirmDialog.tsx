import { Pressable, Text, View } from 'react-native';

import { DialogModal } from '../DialogModal/DialogModal';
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

export function ConfirmDialog({
  visible,
  title,
  message,
  actions,
  onClose,
}: ConfirmDialogProps) {
  const stacked = actions.length > 2;

  return (
    <DialogModal visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <View style={stacked ? styles.actionsStack : styles.actionsRow}>
        {actions.map((action) => {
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
