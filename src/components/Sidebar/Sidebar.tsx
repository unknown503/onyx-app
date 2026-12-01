import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Touchable } from '../Touchable/Touchable';
import { colors, spacing } from '../../theme';
import type { Folder, LibraryCounts, Selection } from '../../types';
import { styles } from './styles';

export type SidebarProps = {
  folders: Folder[];
  counts: LibraryCounts;
  selection: Selection;
  managing: boolean;
  onToggleManaging: () => void;
  onSelect: (selection: Selection) => void;
  onOpenTrash: () => void;
  onOpenSettings: () => void;
  onCreateFolder: () => void;
  onEditFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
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
  managing,
  onToggleManaging,
  onSelect,
  onOpenTrash,
  onOpenSettings,
  onCreateFolder,
  onEditFolder,
  onDeleteFolder,
  onFolderActions,
}: SidebarProps) {
  const insets = useSafeAreaInsets();
  const isManaging = managing && folders.length > 0;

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

        <Text style={styles.section}>Folders</Text>
        {folders.length === 0 ? (
          <Text style={styles.emptyFolders}>No folders yet.</Text>
        ) : (
          folders.map((folder) =>
            isManaging ? (
              <View key={folder.id} style={styles.manageRow}>
                <View style={[styles.dot, { backgroundColor: folder.color }]} />
                <Text style={styles.manageLabel} numberOfLines={1}>
                  {folder.name}
                </Text>
                <Pressable style={({ pressed }) => [styles.manageAction, pressed && styles.pressed]} onPress={() => onEditFolder(folder)}>
                  <Text style={styles.manageActionText}>Edit</Text>
                </Pressable>
                <Pressable style={({ pressed }) => [styles.manageAction, pressed && styles.pressed]} onPress={() => onDeleteFolder(folder)}>
                  <Text style={styles.manageDeleteText}>Delete</Text>
                </Pressable>
              </View>
            ) : (
              <NavRow
                key={folder.id}
                label={folder.name}
                count={counts.byFolder[folder.id] ?? 0}
                color={folder.color}
                active={selection.type === 'folder' && selection.folderId === folder.id}
                onPress={() => onSelect({ type: 'folder', folderId: folder.id })}
                onLongPress={() => onFolderActions(folder)}
              />
            ),
          )
        )}
      </ScrollView>

      <View style={styles.folderControls}>
        <Pressable style={styles.create} onPress={onCreateFolder}>
          <Text style={styles.createLabel}>New folder</Text>
        </Pressable>
        {folders.length > 0 ? (
          <Pressable
            style={[styles.manageToggle, isManaging && styles.manageToggleActive]}
            onPress={onToggleManaging}
          >
            <Text style={[styles.manageToggleLabel, isManaging && styles.manageToggleLabelActive]}>
              {isManaging ? 'Done' : 'Manage'}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Pressable style={styles.trash} onPress={onOpenTrash}>
        <Text style={styles.trashLabel}>Trash</Text>
        <Text style={styles.trashCount}>{counts.trash}</Text>
      </Pressable>
    </View>
  );
}

function NavRow({ label, count, color, active, onPress, onLongPress }: NavRowProps) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, active && styles.rowActive, pressed && styles.pressed]}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.rowLabel, active && styles.rowLabelActive]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.count}>{count}</Text>
    </Pressable>
  );
}
