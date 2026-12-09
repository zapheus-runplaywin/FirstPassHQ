import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ZoomableImage } from '@/components/zoomable-image';
import { FirstPass } from '@/constants/club';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  type ChatFile,
  chatFileLinks,
  downloadChatFile,
  FILE_LINK_SECONDS,
  fileKindLabel,
  fileSizeLabel,
  isPhoto,
  type PendingFile,
  photoTileSize,
} from '@/lib/chat-files';

/**
 * Links to the photos among these files, made in one call for the ones not
 * linked yet and made again before they run out. A list that refreshes every
 * few seconds doesn't ask again for links it has.
 */
export function useChatFileLinks(files: ChatFile[]) {
  const [links, setLinks] = useState<Map<string, string>>(new Map());
  const made = useRef<Map<string, number>>(new Map());
  const wanted = files.filter((f) => isPhoto(f.content_type)).map((f) => f.path);
  const key = wanted.join('|');

  useEffect(() => {
    const stale = Date.now() - (FILE_LINK_SECONDS - 600) * 1000;
    const missing = key
      .split('|')
      .filter((p) => p && (made.current.get(p) ?? 0) < stale);
    if (missing.length === 0) return;
    let current = true;
    chatFileLinks(missing).then((found) => {
      if (!current || found.size === 0) return;
      const now = Date.now();
      for (const p of found.keys()) made.current.set(p, now);
      setLinks((shown) => new Map([...shown, ...found]));
    });
    return () => {
      current = false;
    };
  }, [key]);

  return links;
}

/**
 * A post's photos and files, under its text. Tapping a photo opens it full
 * screen; tapping a file saves it (the share sheet on a phone, a download on
 * the web).
 */
export function ChatFileTiles({
  files,
  links,
  maxWidth = 240,
  onOpenPhoto,
  onOpenFile,
  onError,
}: {
  files: ChatFile[];
  links: Map<string, string>;
  maxWidth?: number;
  onOpenPhoto: (file: ChatFile) => void;
  /**
   * In place of saving a file: for a safeguarding officer under message
   * access, who reads a PDF in the app and saves nothing.
   */
  onOpenFile?: (file: ChatFile) => void;
  onError?: (message: string) => void;
}) {
  const theme = useTheme();
  const photos = files.filter((f) => isPhoto(f.content_type));
  const others = files.filter((f) => !isPhoto(f.content_type));
  const [saving, setSaving] = useState<string | null>(null);

  async function save(file: ChatFile) {
    if (onOpenFile) {
      onOpenFile(file);
      return;
    }
    setSaving(file.id);
    try {
      await downloadChatFile(file);
    } catch (e) {
      onError?.((e as Error).message);
    } finally {
      setSaving(null);
    }
  }

  // One photo keeps its shape; two or more sit in squares, two to a row.
  const square = Math.floor((maxWidth - Spacing.one) / 2);
  return (
    <View style={styles.tiles}>
      {photos.length ? (
        <View style={[styles.photos, { maxWidth }]}>
          {photos.map((f) => {
            const size = photos.length === 1 ? photoTileSize(f, maxWidth) : { width: square, height: square };
            const uri = links.get(f.path);
            return (
              <Pressable
                key={f.id}
                accessibilityRole="imagebutton"
                accessibilityLabel={`Photo ${f.name}. Opens full screen`}
                onPress={() => onOpenPhoto(f)}
                style={[styles.photo, size, { backgroundColor: theme.backgroundSelected }]}>
                {uri ? (
                  <Image
                    source={{ uri, cacheKey: f.path }}
                    // Cached by the file's path, not its link, so a photo
                    // already seen isn't downloaded again.
                    cachePolicy="memory-disk"
                    recyclingKey={f.path}
                    contentFit="cover"
                    transition={120}
                    style={StyleSheet.absoluteFill}
                  />
                ) : (
                  <ActivityIndicator />
                )}
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {others.map((f) => (
        <Pressable
          key={f.id}
          accessibilityRole="button"
          accessibilityLabel={`${onOpenFile ? 'Open' : 'Download'} ${f.name}, ${fileKindLabel(f.content_type)}, ${fileSizeLabel(f.size_bytes)}`}
          disabled={saving === f.id || (!!onOpenFile && f.content_type !== 'application/pdf')}
          onPress={() => save(f)}
          style={({ pressed }) => [
            styles.file,
            { maxWidth, backgroundColor: pressed ? theme.backgroundSelected : theme.background },
          ]}>
          <Icon name="file-text" size={22} color={theme.tint} />
          <View style={styles.fileText}>
            <ThemedText type="small" numberOfLines={1}>
              {f.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.meta}>
              {fileKindLabel(f.content_type)} · {fileSizeLabel(f.size_bytes)}
            </ThemedText>
          </View>
          {saving === f.id ? (
            <ActivityIndicator />
          ) : onOpenFile ? (
            f.content_type === 'application/pdf' ? (
              <Icon name="eye" size={20} color={theme.textSecondary} />
            ) : null
          ) : (
            <Icon name="download" size={20} color={theme.textSecondary} />
          )}
        </Pressable>
      ))}
    </View>
  );
}

/**
 * A photo full screen: pinch or double-tap to zoom, Save to keep it, Close
 * (or the back gesture) to go back to the group.
 */
export function PhotoViewer({
  file,
  link,
  onClose,
  canSave = true,
}: {
  file: ChatFile | null;
  link: string | undefined;
  onClose: () => void;
  /** False for a safeguarding officer under message access, who saves nothing. */
  canSave?: boolean;
}) {
  const [saving, setSaving] = useState(false);
  // Errors and a link of its own belong to the photo they came with.
  const [failed, setFailed] = useState<{ path: string; message: string } | null>(null);
  const [fetched, setFetched] = useState<{ path: string; url?: string } | null>(null);
  const url = link ?? (file && fetched?.path === file.path ? fetched.url : undefined);
  const error = file && failed?.path === file.path ? failed.message : null;
  const setError = (message: string | null) =>
    setFailed(file && message ? { path: file.path, message } : null);

  // A photo opened before its tile's link arrived gets one of its own.
  useEffect(() => {
    if (!file || link) return;
    let current = true;
    chatFileLinks([file.path]).then(
      (found) => current && setFetched({ path: file.path, url: found.get(file.path) }),
    );
    return () => {
      current = false;
    };
  }, [file, link]);

  async function save() {
    if (!file) return;
    setSaving(true);
    setError(null);
    try {
      await downloadChatFile(file);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={!!file} animationType="fade" onRequestClose={onClose} transparent={false}>
      <GestureHandlerRootView style={styles.viewer}>
        <SafeAreaView style={styles.viewer}>
          <View style={styles.bar}>
            <ViewerButton icon="x" label="Close" onPress={onClose} />
            <ThemedText type="small" style={styles.viewerName} numberOfLines={1}>
              {file?.name}
            </ThemedText>
            {canSave ? (
              <ViewerButton icon="download" label="Save" busy={saving} onPress={save} />
            ) : (
              <View style={styles.viewerSpacer} />
            )}
          </View>
          <View style={styles.viewerImage}>
            {url && file ? (
              <ZoomableImage
                uri={url}
                label={file.name}
                onError={() => setError('This photo couldn’t be shown. Close it and try again.')}
              />
            ) : (
              <ActivityIndicator color="#fff" />
            )}
          </View>
          <ThemedText type="small" style={styles.viewerHint}>
            {error ?? 'Pinch to zoom. Double-tap to zoom in or back out.'}
          </ThemedText>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ViewerButton({
  icon,
  label,
  busy,
  onPress,
}: {
  icon: 'x' | 'download';
  label: string;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.viewerButton, pressed ? styles.pressed : null]}>
      {busy ? <ActivityIndicator color="#fff" /> : <Icon name={icon} size={20} color="#fff" />}
      <ThemedText type="smallBold" style={styles.viewerButtonText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** The photos and files chosen for the next post, above the box to write in. */
export function PendingFiles({
  files,
  onRemove,
  busy,
}: {
  files: PendingFile[];
  onRemove: (key: string) => void;
  busy: boolean;
}) {
  const theme = useTheme();
  if (files.length === 0) return null;
  return (
    <View style={styles.pending} accessibilityLabel="Files to send">
      {files.map((f) => (
        <View
          key={f.key}
          style={[styles.pendingItem, { backgroundColor: theme.backgroundElement }]}>
          {isPhoto(f.mimeType) ? (
            <Image source={{ uri: f.uri }} style={styles.pendingThumb} contentFit="cover" />
          ) : (
            <Icon name="file-text" size={18} color={theme.tint} />
          )}
          <ThemedText type="small" numberOfLines={1} style={styles.pendingName}>
            {f.name}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Take off ${f.name}`}
            disabled={busy}
            onPress={() => onRemove(f.key)}
            hitSlop={10}>
            <Icon name="x" size={16} color={theme.textSecondary} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: {
    gap: Spacing.one,
    marginTop: Spacing.half,
  },
  photos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  photo: {
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    borderRadius: 10,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  fileText: {
    flex: 1,
    minWidth: 0,
  },
  meta: {
    fontSize: 12,
  },
  viewer: {
    flex: 1,
    backgroundColor: FirstPass.navy,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  viewerName: {
    flex: 1,
    color: '#fff',
    textAlign: 'center',
  },
  viewerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 44,
    paddingHorizontal: Spacing.two,
  },
  viewerButtonText: {
    color: '#fff',
  },
  pressed: {
    opacity: 0.6,
  },
  viewerSpacer: {
    width: 64,
  },
  viewerImage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerHint: {
    color: '#fff',
    opacity: 0.8,
    textAlign: 'center',
    padding: Spacing.three,
  },
  pending: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  pendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    maxWidth: '48%',
    borderRadius: 18,
    paddingLeft: Spacing.one,
    paddingRight: Spacing.two,
    minHeight: 36,
  },
  pendingThumb: {
    width: 28,
    height: 28,
    borderRadius: 6,
  },
  pendingName: {
    flexShrink: 1,
  },
});
