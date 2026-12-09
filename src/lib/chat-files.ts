import * as Crypto from 'expo-crypto';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

/**
 * Files and photos in chat groups (MSG-17). Off until an admin turns them on
 * in Club setup › Chat groups, and by default left out of any group with a
 * member under 18 (chat_group_file_status says, group by group).
 *
 * Photos are shrunk on the phone before they upload (longest side 1600
 * pixels, JPEG at 70%): a 4 MB phone photo goes up as about 300 KB, which
 * saves the club's storage, every member's data and the upload time on a slow
 * connection. Nothing over 10 MB is taken, here or by the database.
 */

export const CHAT_FILES_BUCKET = 'chat-files';
/** 10 MB: the most one file can be, after a photo is shrunk. */
export const MAX_CHAT_FILE_BYTES = 10 * 1024 * 1024;
/** Photos or files on one post. */
export const MAX_CHAT_FILES = 4;
/** A photo's longest side once shrunk, in pixels. Big enough to read a whiteboard. */
export const PHOTO_LONG_EDGE = 1600;
/** JPEG quality a photo is saved at once shrunk. */
export const PHOTO_QUALITY = 0.7;
/** How long a link to a file lasts. Photos are cached by their path, not their link. */
export const FILE_LINK_SECONDS = 3600;

/** The kinds of file a post can hold; the bucket and post_chat_files() take the same. */
export const CHAT_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
] as const;

/** What the document picker offers: everything above but photos, which have their own button. */
export const DOCUMENT_PICKER_TYPES = CHAT_FILE_TYPES.filter((t) => !t.startsWith('image/'));

/**
 * Files in one group for the signed-in member (chat_group_file_status):
 * 'send' they add them; 'see_under_18' they post but can't add files (under
 * 18, or posting for a child, where only adults send them); 'see' they don't
 * post here; 'under_18' off in this group because a member under 18 is in
 * it; 'off' off for the club.
 */
export type ChatFileStatus = 'send' | 'see_under_18' | 'see' | 'under_18' | 'off';

/** What the club does in groups with a member under 18. */
export type ChatFilesUnder18 = 'left_out' | 'see_only' | 'send';

export type ChatFilesSettings = { on: boolean; under18: ChatFilesUnder18 };

export const UNDER_18_FILE_CHOICES: { value: ChatFilesUnder18; label: string; detail: string }[] = [
  {
    value: 'left_out',
    label: 'Leave out',
    detail: 'No files or photos in any group with a member under 18, from anyone.',
  },
  {
    value: 'see_only',
    label: 'Adults send',
    detail:
      'Adults send files and photos in groups with under 18s; members under 18 see them but can’t send any.',
  },
  {
    value: 'send',
    label: 'Under 18s send too',
    detail:
      'Members under 18 send them too, only where they may post. Their parents see every one, and coaches can hide any.',
  },
];

export const FILES_DETAIL =
  'Members add up to 4 photos or files to a post: PDF, Word, Excel, PowerPoint or text, up to 10 MB each. Photos are made smaller before they’re sent. Members tap a photo to see it full screen, and can save any file.';

export const FILES_UNDER_18_DETAIL =
  'What happens in a group with a member under 18 in it. Parents and guardians don’t count as under 18.';

/** One file on a post, as chat_post_files gives it. */
export type ChatFile = {
  id: string;
  message_id: string;
  path: string;
  name: string;
  content_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  /** The post had no words of its own: its text is "Sent a photo". */
  auto_text: boolean;
};

/** A photo or file chosen to post, not yet sent. */
export type PendingFile = {
  key: string;
  uri: string;
  name: string;
  mimeType: string;
  size: number | null;
  width?: number;
  height?: number;
  /** On the web, the picked file itself. */
  file?: Blob;
};

export function isPhoto(contentType: string) {
  return contentType.startsWith('image/');
}

/** Such as "350 KB" or "2.4 MB". */
export function fileSizeLabel(bytes: number) {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

/** A word for the kind of file, under its name. */
export function fileKindLabel(contentType: string) {
  if (isPhoto(contentType)) return 'Photo';
  if (contentType === 'application/pdf') return 'PDF';
  if (contentType.includes('word')) return 'Word';
  if (contentType.includes('excel') || contentType.includes('spreadsheet')) return 'Excel';
  if (contentType.includes('powerpoint') || contentType.includes('presentation')) return 'PowerPoint';
  if (contentType === 'text/csv') return 'CSV';
  return 'Text';
}

export function guessFileType(name: string) {
  const extension = name.split('.').pop()?.toLowerCase();
  switch (extension) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'heic':
      return 'image/heic';
    case 'heif':
      return 'image/heif';
    case 'pdf':
      return 'application/pdf';
    case 'doc':
      return 'application/msword';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'xls':
      return 'application/vnd.ms-excel';
    case 'xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'ppt':
      return 'application/vnd.ms-powerpoint';
    case 'pptx':
      return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    case 'csv':
      return 'text/csv';
    case 'txt':
      return 'text/plain';
    default:
      return 'application/octet-stream';
  }
}

/** A photo from the camera roll or camera, ready to shrink and send. */
export function pendingFromPhoto(asset: ImagePickerAsset): PendingFile {
  const mimeType = asset.mimeType ?? 'image/jpeg';
  return {
    key: Crypto.randomUUID(),
    uri: asset.uri,
    name: asset.fileName || `photo-${Date.now()}.jpg`,
    mimeType,
    size: asset.fileSize ?? null,
    width: asset.width || undefined,
    height: asset.height || undefined,
    file: asset.file,
  };
}

/** A file from the file picker, ready to send. */
export function pendingFromDocument(asset: DocumentPickerAsset): PendingFile {
  return {
    key: Crypto.randomUUID(),
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType || guessFileType(asset.name),
    size: asset.size ?? null,
    file: asset.file,
  };
}

/** Why a chosen file can't be sent, or null when it can. */
export function chatFileProblem(file: Pick<PendingFile, 'name' | 'mimeType' | 'size'>) {
  if (!(CHAT_FILE_TYPES as readonly string[]).includes(file.mimeType)) {
    return `${file.name} can’t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file.`;
  }
  if (file.size && file.size > MAX_CHAT_FILE_BYTES) {
    return `${file.name} is ${fileSizeLabel(file.size)}. Files can be up to 10 MB.`;
  }
  return null;
}

/**
 * The size a photo is shrunk to: its longest side at most PHOTO_LONG_EDGE,
 * the same shape. Null when it's small enough already (it's still saved as
 * JPEG, so it shrinks and a HEIC photo opens everywhere).
 */
export function shrunkSize(width?: number, height?: number) {
  if (!width || !height) return null;
  const longest = Math.max(width, height);
  if (longest <= PHOTO_LONG_EDGE) return null;
  const scale = PHOTO_LONG_EDGE / longest;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Shrinks a photo on the phone, as a JPEG. Files that aren't photos come back
 * as they are. If shrinking fails, the photo goes as picked (still under
 * 10 MB, or refused).
 */
export async function shrinkPhoto(pending: PendingFile): Promise<PendingFile> {
  if (!isPhoto(pending.mimeType)) return pending;
  try {
    const context = ImageManipulator.manipulate(pending.uri);
    const size = shrunkSize(pending.width, pending.height);
    if (size) context.resize({ width: size.width, height: null });
    const image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: PHOTO_QUALITY });
    const bytes = await sizeOf(saved.uri);
    return {
      ...pending,
      uri: saved.uri,
      name: jpegName(pending.name),
      mimeType: 'image/jpeg',
      size: bytes ?? pending.size,
      width: saved.width,
      height: saved.height,
      file: undefined,
    };
  } catch {
    return pending;
  }
}

/** photo.HEIC → photo.jpg */
export function jpegName(name: string) {
  const base = name.replace(/\.[^./]+$/, '') || 'photo';
  return `${base}.jpg`;
}

async function sizeOf(uri: string): Promise<number | null> {
  try {
    if (Platform.OS === 'web') return (await (await fetch(uri)).blob()).size;
    return new File(uri).size ?? null;
  } catch {
    return null;
  }
}

async function bodyOf(pending: PendingFile): Promise<Blob | ArrayBuffer> {
  if (Platform.OS === 'web') return pending.file ?? (await (await fetch(pending.uri)).blob());
  return new File(pending.uri).arrayBuffer();
}

export function safeFileName(name: string) {
  return name.replace(/[^\w.\- ]+/g, '_').slice(-100) || 'file';
}

/**
 * Sends a post with files: each file uploads into the group's folder (under
 * the sender's own part of it), then one call makes the post. If anything
 * fails, what uploaded is taken back so nothing is left in storage. Photos
 * should already be shrunk.
 */
export async function sendChatFiles(
  groupId: string,
  myId: string,
  body: string,
  files: PendingFile[],
  onProgress?: (done: number, total: number) => void,
) {
  if (files.length === 0) throw new Error('Choose a photo or file first.');
  if (files.length > MAX_CHAT_FILES) throw new Error(`A post can have up to ${MAX_CHAT_FILES} photos or files.`);
  for (const f of files) {
    const problem = chatFileProblem(f);
    if (problem) throw new Error(problem);
  }
  const uploaded: { path: string; pending: PendingFile }[] = [];
  const bucket = supabase.storage.from(CHAT_FILES_BUCKET);
  try {
    for (const pending of files) {
      const path = `${groupId}/${myId}/${Crypto.randomUUID()}/${safeFileName(pending.name)}`;
      const { error } = await bucket.upload(path, await bodyOf(pending), {
        contentType: pending.mimeType,
        upsert: false,
      });
      if (error) throw new Error(`${pending.name} didn’t upload: ${error.message}`);
      uploaded.push({ path, pending });
      onProgress?.(uploaded.length, files.length);
    }
    const { error } = await supabase.rpc('post_chat_files', {
      p_group_id: groupId,
      p_body: body,
      p_files: uploaded.map(({ path, pending }) => ({
        path,
        name: pending.name,
        content_type: pending.mimeType,
        width: pending.width ?? null,
        height: pending.height ?? null,
      })),
    });
    if (error) throw new Error(error.message);
  } catch (e) {
    if (uploaded.length) await bucket.remove(uploaded.map((u) => u.path));
    throw e;
  }
}

/** The files of the given posts, by post. */
export function filesByPost(rows: ChatFile[]) {
  const out = new Map<string, ChatFile[]>();
  for (const row of rows) out.set(row.message_id, [...(out.get(row.message_id) ?? []), row]);
  return out;
}

/** Whether to show a post's text: not when it's only the "Sent a photo" line and its files show. */
export function showPostText(files: ChatFile[] | undefined) {
  return !files?.length || !files.some((f) => f.auto_text);
}

/** The files of these posts that the signed-in member sees. */
export async function loadChatFiles(messageIds: string[]) {
  if (messageIds.length === 0) return new Map<string, ChatFile[]>();
  const { data } = await supabase.rpc('chat_post_files', { p_message_ids: messageIds.slice(-200) });
  return filesByPost((data as ChatFile[] | null) ?? []);
}

/** Links to these stored files, by path. Paths the member can't see are left out. */
export async function chatFileLinks(paths: string[]) {
  const out = new Map<string, string>();
  if (paths.length === 0) return out;
  try {
    const { data } = await supabase.storage
      .from(CHAT_FILES_BUCKET)
      .createSignedUrls(paths, FILE_LINK_SECONDS);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl && !row.error) out.set(row.path, row.signedUrl);
    }
  } catch {
    // No connection: the photos show once the group refreshes.
  }
  return out;
}

/**
 * Saves a file to the phone through the share sheet (Save to Files, Save
 * Image, email, OneDrive and so on). On the web it downloads.
 */
export async function downloadChatFile(file: Pick<ChatFile, 'path' | 'name' | 'content_type'>) {
  const bucket = supabase.storage.from(CHAT_FILES_BUCKET);
  if (Platform.OS === 'web') {
    const { data, error } = await bucket.createSignedUrl(file.path, 60, { download: file.name });
    if (error || !data) throw new Error('That file couldn’t be downloaded. Try again.');
    window.open(data.signedUrl, '_blank', 'noopener');
    return;
  }
  const { data, error } = await bucket.createSignedUrl(file.path, 60);
  if (error || !data) throw new Error('That file couldn’t be downloaded. Try again.');
  const destination = new File(Paths.cache, safeFileName(file.name));
  const saved = await File.downloadFileAsync(data.signedUrl, destination, { idempotent: true });
  try {
    await Sharing.shareAsync(saved.uri, { mimeType: file.content_type, dialogTitle: file.name });
  } finally {
    // The copy made for the share sheet isn't left in the app's cache.
    try {
      saved.delete();
    } catch {}
  }
}

/**
 * A two-minute link to a file for a safeguarding officer under approved
 * message access, to view in the app (the storage rules check the access).
 */
export async function accessedFileUrl(path: string) {
  const { data, error } = await supabase.storage.from(CHAT_FILES_BUCKET).createSignedUrl(path, 120);
  if (error || !data) throw new Error('That file couldn’t be opened. Try again.');
  return data.signedUrl;
}

/** The line under a group's posts saying where files stand, or null. */
export function fileStatusNote(status: ChatFileStatus | null) {
  switch (status) {
    case 'under_18':
      return 'Files and photos are off in groups with members under 18.';
    case 'see_under_18':
      return 'You can see files and photos here, but members under 18 can’t send them.';
    default:
      return null;
  }
}

/** What the attach button can add now, given what's already chosen. */
export function filesLeft(chosen: number) {
  return Math.max(0, MAX_CHAT_FILES - chosen);
}

/** The size a photo's tile is drawn at in a post, keeping its shape. */
export function photoTileSize(
  file: Pick<ChatFile, 'width' | 'height'>,
  maxWidth: number,
  maxHeight = 260,
) {
  const w = file.width ?? 4;
  const h = file.height ?? 3;
  const scale = Math.min(maxWidth / w, maxHeight / h);
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}
