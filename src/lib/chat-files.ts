import * as Crypto from 'expo-crypto';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { File, FileMode, Paths } from 'expo-file-system';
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
 *
 * Safe files only (cyber risks, Matt, 9 December 2026): every photo is
 * redrawn as a new JPEG, which keeps only its pixels, so its location and
 * other EXIF data never leave the phone, and a photo that can't be redrawn
 * isn't sent. Documents are PDFs, modern Office files (which can't hold
 * macros) and plain text, and their first bytes must match their kind before
 * they upload. Every file is named with its kind's extension; the database
 * checks the kind and the name again (chat_file_name_ok).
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
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
] as const;

/** The extensions a stored file of each kind may have; the first is the one it's given. */
export const FILE_EXTENSIONS: Record<(typeof CHAT_FILE_TYPES)[number], string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'application/pdf': ['pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['pptx'],
  'text/plain': ['txt'],
  'text/csv': ['csv'],
};

/** Photos the phone may hand over; each is redrawn as a JPEG before it's sent. */
export const PHOTO_PICKER_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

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

/** A file's kind in a few capitals, for the small square beside its name: "PDF", "DOC". */
export function fileBadge(contentType: string) {
  if (contentType === 'application/pdf') return 'PDF';
  if (contentType.includes('word')) return 'DOC';
  if (contentType.includes('excel') || contentType.includes('spreadsheet')) return 'XLS';
  if (contentType.includes('powerpoint') || contentType.includes('presentation')) return 'PPT';
  if (contentType === 'text/csv') return 'CSV';
  if (isPhoto(contentType)) return 'JPG';
  return 'TXT';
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
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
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
 * Shrinks a photo on the phone and redraws it as a new JPEG, which keeps only
 * its pixels: its location and other EXIF data are left behind. Files that
 * aren't photos come back as they are. A photo that can't be redrawn is
 * refused (an error), never sent as picked.
 */
export async function shrinkPhoto(pending: PendingFile): Promise<PendingFile> {
  if (!isPhoto(pending.mimeType)) return pending;
  if (!PHOTO_PICKER_TYPES.includes(pending.mimeType)) {
    throw new Error(`${pending.name} can’t be sent. Send a photo, PDF, Word, Excel, PowerPoint or text file.`);
  }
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
    throw new Error(`${pending.name} couldn’t be got ready to send. Try another photo.`);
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
 * A safe name ending in its kind's extension: "plan.pdf.exe" sent as a PDF is
 * stored as "plan.pdf.exe.pdf", so it only ever opens as a PDF. The database
 * refuses a name that doesn't match (chat_file_name_ok).
 */
export function nameForType(name: string, type: string) {
  const extensions = FILE_EXTENSIONS[type as keyof typeof FILE_EXTENSIONS];
  const safe = safeFileName(name);
  if (!extensions) return safe;
  const current = safe.match(/\.([A-Za-z0-9]+)$/)?.[1]?.toLowerCase();
  if (current && extensions.includes(current)) return safe;
  return `${safe.slice(0, 95)}.${extensions[0]}`;
}

const startsWith = (bytes: Uint8Array, signature: number[]) =>
  bytes.length >= signature.length && signature.every((b, i) => bytes[i] === b);

/**
 * Whether a file's first bytes are what its kind says: a JPEG starts FF D8 FF,
 * a PDF "%PDF-", a .docx/.xlsx/.pptx is a zip ("PK"); text has no zero bytes
 * and isn't a web page, SVG or other markup. Catches a program or web page
 * renamed as a PDF before it leaves the phone.
 */
export function contentMatchesType(bytes: Uint8Array, type: string) {
  switch (type) {
    case 'image/jpeg':
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case 'application/pdf':
      return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]);
    case 'text/plain':
    case 'text/csv': {
      if (bytes.includes(0)) return false;
      let start = startsWith(bytes, [0xef, 0xbb, 0xbf]) ? 3 : 0;
      while (start < bytes.length && [0x20, 0x09, 0x0a, 0x0d].includes(bytes[start])) start += 1;
      // "<": HTML, SVG and XML; "MZ" and "\x7fELF": programs.
      return bytes[start] !== 0x3c && !startsWith(bytes.subarray(start), [0x4d, 0x5a]) && !startsWith(bytes, [0x7f, 0x45, 0x4c, 0x46]);
    }
    default:
      return false;
  }
}

/** The first bytes of a chosen file, to check its kind. */
export async function readFirstBytes(pending: PendingFile, count = 512): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const blob = pending.file ?? (await (await fetch(pending.uri)).blob());
    return new Uint8Array(await blob.slice(0, count).arrayBuffer());
  }
  const handle = new File(pending.uri).open(FileMode.ReadOnly);
  try {
    return await handle.readBytes(count);
  } finally {
    handle.close();
  }
}

/**
 * Gets a chosen file ready to send: a photo is shrunk and redrawn (its
 * location left behind); then its kind, size and first bytes are checked.
 * Returns the file to send, or why it can't be sent.
 */
export async function prepareChatFile(
  pending: PendingFile,
): Promise<{ file: PendingFile; problem: null } | { file: null; problem: string }> {
  let file: PendingFile;
  try {
    file = await shrinkPhoto(pending);
  } catch (e) {
    return { file: null, problem: (e as Error).message };
  }
  const problem = chatFileProblem(file);
  if (problem) return { file: null, problem };
  let bytes: Uint8Array;
  try {
    bytes = await readFirstBytes(file);
  } catch {
    return { file: null, problem: `${file.name} couldn’t be read. Try choosing it again.` };
  }
  if (!contentMatchesType(bytes, file.mimeType)) {
    return {
      file: null,
      problem: `${file.name} isn’t really a ${fileKindLabel(file.mimeType)} file, so it can’t be sent.`,
    };
  }
  return { file: { ...file, name: nameForType(file.name, file.mimeType) }, problem: null };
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
      const path = `${groupId}/${myId}/${Crypto.randomUUID()}/${nameForType(pending.name, pending.mimeType)}`;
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
