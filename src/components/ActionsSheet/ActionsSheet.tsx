import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Folder } from '@/types';
import { haptics } from '@/utils/haptics';
import { colors, spacing } from '@/utils/theme';
import { Touchable } from '@/components/Touchable/Touchable';
import { ArrowLeft, Check, Folder as FolderIcon, FolderOff, FolderOpen, Pin, Share, Trash } from '@/components/icons';
import { styles } from './styles';

export type ActionsSheetProps = {
  visible: boolean;
  title: string;
  pinned: boolean;
  onClose: () => void;
  onShare: () => void;
  onTogglePin: () => void;
  onTrash: () => void;
  subtitle?: string;
  folders?: Folder[];
  folderId?: string | null;
  onSelectFolder?: (folderId: string | null) => void;
  canShare?: boolean;
  canPin?: boolean;
};

const OPEN_MS = 140;
const CLOSE_MS = 110;
const SLIDE_DISTANCE = 320;
const DISMISS_DRAG = 80;

function SheetContent({
  visible,
  onHidden,
  title,
  pinned,
  onClose,
  onShare,
  onTogglePin,
  onTrash,
  subtitle,
  folders,
  folderId,
  onSelectFolder,
  canShare = true,
  canPin = true,
}: ActionsSheetProps & { onHidden: () => void }) {
  const [choosingFolder, setChoosingFolder] = useState(false);
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.Value(0));

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) => gesture.dy > 4,
        onPanResponderMove: (_, gesture) => drag.setValue(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > DISMISS_DRAG || gesture.vy > 0.8) {
            onClose();
            return;
          }
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [drag, onClose],
  );

  useEffect(() => {
    if (visible) {
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: CLOSE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onHidden();
      }
    });
  }, [visible, progress, drag, onHidden]);

  function choose(action: () => void) {
    haptics.tap();
    onClose();
    action();
  }

  return (
    <>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: insets.bottom + spacing.md,
            transform: [
              {
                translateY: Animated.add(
                  progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [SLIDE_DISTANCE, 0],
                  }),
                  drag,
                ),
              },
            ],
          },
        ]}
      >
        <View style={styles.grabArea} {...pan.panHandlers}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {choosingFolder ? (
              <Touchable
                style={styles.backButton}
                onPress={() => setChoosingFolder(false)}
                accessibilityLabel="Back"
              >
                <ArrowLeft size={22} color={colors.text} />
              </Touchable>
            ) : null}
          </View>
        </View>
        {choosingFolder && folders && onSelectFolder ? (
          <>
            <Touchable style={styles.option} onPress={() => choose(() => onSelectFolder(null))}>
              <FolderOff size={22} color={colors.textDim} />
              <Text style={[styles.label, styles.grow]}>No folder</Text>
              {folderId === null ? (
                <Check size={22} color={colors.accentSoft} />
              ) : null}
            </Touchable>
            {folders.map((folder) => (
              <Touchable
                key={folder.id}
                style={styles.option}
                onPress={() => choose(() => onSelectFolder(folder.id))}
              >
                <FolderIcon size={22} color={folder.color} />
                <Text style={[styles.label, styles.grow]} numberOfLines={1}>
                  {folder.name}
                </Text>
                {folderId === folder.id ? (
                  <Check size={22} color={colors.accentSoft} />
                ) : null}
              </Touchable>
            ))}
          </>
        ) : (
          <>
            <Touchable
              style={[styles.option, !canShare && styles.optionDisabled]}
              onPress={() => choose(onShare)}
              disabled={!canShare}
            >
              <Share
                size={22}
                color={canShare ? colors.textDim : colors.textFaint}
              />
              <Text style={[styles.label, !canShare && styles.labelDisabled]}>Share</Text>
            </Touchable>
            <Touchable
              style={[styles.option, !canPin && styles.optionDisabled]}
              onPress={() => choose(onTogglePin)}
              disabled={!canPin}
            >
              <Pin
                size={22}
                color={canPin ? colors.textDim : colors.textFaint}
              />
              <Text style={[styles.label, !canPin && styles.labelDisabled]}>
                {pinned ? 'Unpin' : 'Pin'}
              </Text>
            </Touchable>
            {folders && onSelectFolder ? (
              <Touchable style={styles.option} onPress={() => setChoosingFolder(true)}>
                <FolderOpen size={22} color={colors.textDim} />
                <Text style={[styles.label, styles.grow]}>Folder</Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {folders.find((folder) => folder.id === folderId)?.name ?? 'None'}
                </Text>
              </Touchable>
            ) : null}
            <Touchable style={styles.option} onPress={() => choose(onTrash)}>
              <Trash size={22} color={colors.danger} />
              <Text style={[styles.label, styles.danger]}>Move to trash</Text>
            </Touchable>
          </>
        )}
      </Animated.View>
    </>
  );
}

export function ActionsSheet(props: ActionsSheetProps) {
  const [rendered, setRendered] = useState(props.visible);
  const { visible, onClose } = props;

  if (visible && !rendered) {
    setRendered(true);
  }

  const hide = useCallback(() => setRendered(false), []);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [visible, onClose]);

  if (!rendered) {
    return null;
  }

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <SheetContent {...props} onHidden={hide} />
    </View>
  );
}
