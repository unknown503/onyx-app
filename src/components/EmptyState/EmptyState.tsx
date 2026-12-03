import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Text, View } from 'react-native';

import { colors } from '../../utils/theme';
import { styles } from './styles';

export type EmptyStateProps = {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  body: string;
};

export function EmptyState({ icon, title, body }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.halo}>
        <View style={styles.mark}>
          <MaterialIcons name={icon} size={36} color={colors.accentSoft} />
        </View>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}
