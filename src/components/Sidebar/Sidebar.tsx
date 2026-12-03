import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Touchable } from '../Touchable/Touchable';
import { colors, spacing } from '../../utils/theme';
import type { Folder, LibraryCounts, Selection } from '../../types';
import { styles } from './styles';

export type SidebarProps = {
  folders: Folder[];
  counts: LibraryCounts;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  onOpenTrash: () => void;
  onOpenSettings: () => void;
  onCreateFolder: () => void;
  onFolderActions: (folder: Folder) => void;
};

type NavRowProps = {
  label: string;
  count: number;
  color: string;
  active: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

export function Sidebar({
  folders,
  counts,
  selection,
  onSelect,
  onOpenTrash,
  onOpenSettings,
  onCreateFolder,
  onFolderActions,
}: SidebarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.panel,
        {
          paddingTop: Math.max(spacing.lg, insets.top + spacing.sm),
          paddingBottom: Math.max(spacing.md, insets.bottom + spacing.sm),
        },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.kicker}>Vault</Text>
          <Text style={styles.brand}>Notes</Text>
        </View>
        <Touchable style={styles.settings} onPress={onOpenSettings} accessibilityLabel="Settings">
          <Text style={styles.settingsIcon}>⚙</Text>
        </Touchable>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.section}>Browse</Text>
        <NavRow
          label="All notes"
          count={counts.all}
          color={colors.accent}
          active={selection.type === 'all'}
          onPress={() => onSelect({ type: 'all' })}
        />
        <NavRow
          label="Uncategorized"
          count={counts.uncategorized}
          color={colors.textFaint}
          active={selection.type === 'uncategorized'}
          onPress={() => onSelect({ type: 'uncategorized' })}
        />

        <View style={styles.sectionRow}>
          <Text style={styles.sectionLabel}>Folders</Text>
          <Touchable
            style={styles.addFolder}
            onPress={onCreateFolder}
            accessibilityLabel="New folder"
          >
            <MaterialCommunityIcons name="folder-plus-outline" size={20} color={colors.textDim} />
          </Touchable>
        </View>
        {folders.length === 0 ? (
          <Text style={styles.emptyFolders}>No folders yet.</Text>
        ) : (
          folders.map((folder) => (
            <NavRow
              key={folder.id}
              label={folder.name}
              count={counts.byFolder[folder.id] ?? 0}
              color={folder.color}
              active={selection.type === 'folder' && selection.folderId === folder.id}
              onPress={() => onSelect({ type: 'folder', folderId: folder.id })}
              onLongPress={() => onFolderActions(folder)}
            />
          ))
        )}
      </ScrollView>

      <Touchable style={styles.trash} onPress={onOpenTrash}>
        <Text style={styles.trashLabel}>Trash</Text>
        <Text style={styles.trashCount}>{counts.trash}</Text>
      </Touchable>
    </View>
  );
}

function NavRow({ label, count, color, active, onPress, onLongPress }: NavRowProps) {
  return (
    <Touchable
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.row, active && styles.rowActive]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.rowLabel, active && styles.rowLabelActive]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.count}>{count}</Text>
    </Touchable>
  );
}
