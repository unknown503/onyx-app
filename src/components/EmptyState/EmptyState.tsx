import { Text, View } from 'react-native';

import { colors } from '@/utils/theme';
import { type IconProps } from '@/components/icons';
import { styles } from './styles';

export type EmptyStateProps = {
  icon: (props: IconProps) => React.ReactNode;
  title: string;
  body: string;
};

export function EmptyState({ icon: Icon, title, body }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.halo}>
        <View style={styles.mark}>
          <Icon size={36} color={colors.accentSoft} />
        </View>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}