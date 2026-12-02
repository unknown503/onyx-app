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

import type { Folder } from '../../types';
import { haptics } from '../../utils/haptics';
import { colors, spacing } from '../../utils/theme';
import { Touchable } from '../Touchable/Touchable';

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
                <View style={styles.backChevron} />
              </Touchable>
            ) : null}
          </View>
        </View>
        {choosingFolder && folders && onSelectFolder ? (
          <>
            <Touchable style={styles.option} onPress={() => choose(() => onSelectFolder(null))}>
              <Text style={styles.label}>{folderId === null ? '✓ ' : ''}No folder</Text>
            </Touchable>
            {folders.map((folder) => (
              <Touchable
                key={folder.id}
                style={styles.option}
                onPress={() => choose(() => onSelectFolder(folder.id))}
              >
                <Text style={[styles.label, { color: folder.color }]}>
                  {folderId === folder.id ? '✓ ' : ''}
                  {folder.name}
                </Text>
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
              <Text style={[styles.label, !canShare && styles.labelDisabled]}>Share</Text>
            </Touchable>
            <Touchable
              style={[styles.option, !canPin && styles.optionDisabled]}
              onPress={() => choose(onTogglePin)}
              disabled={!canPin}
            >
              <Text style={[styles.label, !canPin && styles.labelDisabled]}>
                {pinned ? 'Unpin' : 'Pin'}
              </Text>
            </Touchable>
            {folders && onSelectFolder ? (
              <Touchable style={styles.option} onPress={() => setChoosingFolder(true)}>
                <Text style={styles.label}>
                  Folder
                  <Text style={styles.sub}>
                    {'  '}
                    {folders.find((folder) => folder.id === folderId)?.name ?? 'None'}
                  </Text>
                </Text>
              </Touchable>
            ) : null}
            <Touchable style={styles.option} onPress={() => choose(onTrash)}>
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

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, zIndex: 100, elevation: 100 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bgElevated,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.line,
  },
  grabArea: { paddingTop: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  headerText: { flex: 1 },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  backChevron: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.text,
    transform: [{ rotate: '45deg' }, { translateX: 2 }, { translateY: -2 }],
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginBottom: spacing.sm,
  },
  title: {
    color: colors.textFaint,
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  subtitle: {
    color: colors.textFaint,
    fontSize: 12,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  sub: { color: colors.textFaint, fontSize: 14 },
  option: { paddingHorizontal: spacing.lg, paddingVertical: 15 },
  optionDisabled: { opacity: 0.5 },
  label: { color: colors.text, fontSize: 16 },
  labelDisabled: { color: colors.textFaint },
  danger: { color: colors.danger },
});
