/**
 * Files and photos in chat groups (MSG-17): the rules the app applies before
 * anything leaves the phone, and how it sends, lists and saves files. The
 * database holds the same rules again (supabase/tests/chat-files.sql).
 */
import { ImageManipulator } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import {
  CHAT_FILE_TYPES,
  contentMatchesType,
  FILE_EXTENSIONS,
  guessFileType,
  nameForType,
  prepareChatFile,
  type ChatFile,
  chatFileProblem,
  DOCUMENT_PICKER_TYPES,
  downloadChatFile,
  fileBadge,
  fileKindLabel,
  fileSizeLabel,
  filesByPost,
  filesLeft,
  fileStatusNote,
  jpegName,
  MAX_CHAT_FILE_BYTES,
  MAX_CHAT_FILES,
  PHOTO_LONG_EDGE,
  PHOTO_QUALITY,
  photoTileSize,
  safeFileName,
  sendChatFiles,
  showPostText,
  shrinkPhoto,
  shrunkSize,
  UNDER_18_FILE_CHOICES,
  type PendingFile,
} from '@/lib/chat-files';
import { supabase } from '@/lib/supabase';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'upload-id') }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: { manipulate: jest.fn() },
}));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    size = 321000;
    constructor(...parts: unknown[]) {
      this.uri = parts.map(String).join('/');
    }
    async arrayBuffer() {
      return new ArrayBuffer(8);
    }
    open() {
      return { readBytes: async () => mockFileHeader(this.uri), close: jest.fn() };
    }
    delete = jest.fn();
    static downloadFileAsync = jest.fn(async (_url: string, destination: File) => destination);
  }
  return { File, FileMode: { ReadOnly: 'r' }, Paths: { cache: 'cache' } };
});

/** The first bytes the mocked phone gives for a file, by its uri. */
const mockHeaders: Record<string, string | Uint8Array> = {};
function mockFileHeader(uri: string) {
  const header = mockHeaders[uri] ?? '%PDF-1.7';
  return typeof header === 'string' ? new TextEncoder().encode(header) : header;
}

// The project has no Node type definitions, so just what's used here.
const { readFileSync } = jest.requireActual('fs') as {
  readFileSync(path: string, encoding: 'utf8'): string;
};

/** Jest runs from the project root. */
const migration = readFileSync(
  `${process.cwd()}/supabase/migrations/20261209300000_chat_files.sql`,
  'utf8',
);

const pending = (extra: Partial<PendingFile> = {}): PendingFile => ({
  key: 'k',
  uri: 'file:///photo.heic',
  name: 'IMG_0001.HEIC',
  mimeType: 'image/heic',
  size: 4_000_000,
  width: 4032,
  height: 3024,
  ...extra,
});

const chatFile = (extra: Partial<ChatFile> = {}): ChatFile => ({
  id: 'f1',
  message_id: 'm1',
  path: 'g/me/u/plan.pdf',
  name: 'plan.pdf',
  content_type: 'application/pdf',
  size_bytes: 900_000,
  width: null,
  height: null,
  auto_text: false,
  ...extra,
});

describe('limits', () => {
  it('takes files up to 10 MB, four to a post', () => {
    expect(MAX_CHAT_FILE_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_CHAT_FILES).toBe(4);
    expect(migration).toContain("'chat-files', 'chat-files', false, 10485760");
    expect(migration).toContain('size_bytes <= 10485760');
    expect(migration).toContain("raise exception 'A post can have up to 4 photos or files'");
  });

  it('refuses a file over 10 MB, and takes one of exactly 10 MB', () => {
    expect(chatFileProblem({ name: 'big.pdf', mimeType: 'application/pdf', size: MAX_CHAT_FILE_BYTES + 1 })).toBe(
      'big.pdf is 10 MB. Files can be up to 10 MB.',
    );
    expect(chatFileProblem({ name: 'ok.pdf', mimeType: 'application/pdf', size: MAX_CHAT_FILE_BYTES })).toBeNull();
    // The picker doesn't always know the size: the upload and database check it then.
    expect(chatFileProblem({ name: 'unknown.pdf', mimeType: 'application/pdf', size: null })).toBeNull();
  });

  it('refuses videos, audio and anything not on the list', () => {
    for (const type of [
      'video/mp4', 'audio/mpeg', 'image/gif', 'application/zip', 'application/octet-stream', 'text/html',
      'image/svg+xml', 'application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint',
      'application/vnd.ms-word.document.macroenabled.12', 'application/x-msdownload',
    ]) {
      expect(chatFileProblem({ name: 'x', mimeType: type, size: 10 })).toMatch(/can’t be sent/);
    }
  });

  it('takes the same kinds of file as the storage bucket and the database', () => {
    const bucket = migration.match(/insert into storage\.buckets[\s\S]*?array\[([\s\S]*?)\]/)![1];
    const check = migration.match(/select p_type in \(([\s\S]*?)\);/)![1];
    const listed = (text: string) => [...text.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
    expect(listed(bucket)).toEqual([...CHAT_FILE_TYPES].sort());
    expect(listed(check)).toEqual([...CHAT_FILE_TYPES].sort());
  });

  it('names the same extensions as the database for each kind', () => {
    const check = migration.match(/create or replace function public\.chat_file_name_ok[\s\S]*?\$\$;/)![0];
    const pairs = [...check.matchAll(/when '([^']+)' then array\[([^\]]+)\]/g)].map((m) => [
      m[1],
      [...m[2].matchAll(/'([^']+)'/g)].map((e) => e[1]),
    ]);
    expect(Object.fromEntries(pairs)).toEqual(FILE_EXTENSIONS);
    expect(Object.keys(FILE_EXTENSIONS).sort()).toEqual([...CHAT_FILE_TYPES].sort());
  });

  it('stores photos only as JPEG, and no older Office files that can hold macros', () => {
    expect(CHAT_FILE_TYPES.filter((t) => t.startsWith('image/'))).toEqual(['image/jpeg']);
    expect(guessFileType('form.doc')).toBe('application/octet-stream');
    expect(guessFileType('sheet.xls')).toBe('application/octet-stream');
    expect(guessFileType('deck.ppt')).toBe('application/octet-stream');
    expect(guessFileType('page.html')).toBe('application/octet-stream');
    expect(guessFileType('sheet.xlsm')).toBe('application/octet-stream');
  });

  it('offers documents in the file picker, photos with their own button', () => {
    expect(DOCUMENT_PICKER_TYPES).toContain('application/pdf');
    expect(DOCUMENT_PICKER_TYPES.some((t) => t.startsWith('image/'))).toBe(false);
  });

  it('counts what the paperclip can still add', () => {
    expect(filesLeft(0)).toBe(4);
    expect(filesLeft(3)).toBe(1);
    expect(filesLeft(6)).toBe(0);
  });
});

describe('shrinking photos', () => {
  it('works out the size, longest side 1,600 pixels, same shape', () => {
    expect(PHOTO_LONG_EDGE).toBe(1600);
    expect(shrunkSize(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(shrunkSize(3024, 4032)).toEqual({ width: 1200, height: 1600 });
    expect(shrunkSize(1200, 900)).toBeNull();
    expect(shrunkSize(undefined, 900)).toBeNull();
  });

  it('resizes a big photo and saves it as a JPEG at 70%', async () => {
    const context = {
      resize: jest.fn(),
      renderAsync: jest.fn(async () => ({
        saveAsync: jest.fn(async (options: unknown) => {
          expect(options).toEqual({ format: 'jpeg', compress: PHOTO_QUALITY });
          return { uri: 'file:///small.jpg', width: 1600, height: 1200 };
        }),
      })),
    };
    (ImageManipulator.manipulate as jest.Mock).mockReturnValue(context);
    const small = await shrinkPhoto(pending());
    expect(context.resize).toHaveBeenCalledWith({ width: 1600, height: null });
    expect(small).toMatchObject({
      uri: 'file:///small.jpg',
      name: 'IMG_0001.jpg',
      mimeType: 'image/jpeg',
      size: 321000,
      width: 1600,
      height: 1200,
    });
  });

  it('still turns a small photo into a JPEG, without resizing it', async () => {
    const context = {
      resize: jest.fn(),
      renderAsync: jest.fn(async () => ({
        saveAsync: jest.fn(async () => ({ uri: 'file:///same.jpg', width: 800, height: 600 })),
      })),
    };
    (ImageManipulator.manipulate as jest.Mock).mockReturnValue(context);
    const out = await shrinkPhoto(pending({ width: 800, height: 600, mimeType: 'image/png', name: 'board.png' }));
    expect(context.resize).not.toHaveBeenCalled();
    expect(out.name).toBe('board.jpg');
    expect(out.mimeType).toBe('image/jpeg');
  });

  it('leaves files that aren’t photos alone', async () => {
    (ImageManipulator.manipulate as jest.Mock).mockClear();
    const doc = pending({ mimeType: 'application/pdf', name: 'plan.pdf' });
    expect(await shrinkPhoto(doc)).toBe(doc);
    expect(ImageManipulator.manipulate).not.toHaveBeenCalled();
  });

  it('never sends a photo as picked (with its location) if it can’t be redrawn', async () => {
    (ImageManipulator.manipulate as jest.Mock).mockImplementation(() => {
      throw new Error('no native module');
    });
    await expect(shrinkPhoto(pending())).rejects.toThrow(
      'IMG_0001.HEIC couldn’t be got ready to send. Try another photo.',
    );
  });

  it('refuses pictures that aren’t photos, such as GIFs and SVGs', async () => {
    (ImageManipulator.manipulate as jest.Mock).mockClear();
    for (const [name, mimeType] of [['a.gif', 'image/gif'], ['logo.svg', 'image/svg+xml']]) {
      await expect(shrinkPhoto(pending({ name, mimeType }))).rejects.toThrow(`${name} can’t be sent.`);
    }
    expect(ImageManipulator.manipulate).not.toHaveBeenCalled();
  });

  it('names a shrunk photo .jpg', () => {
    expect(jpegName('IMG_0001.HEIC')).toBe('IMG_0001.jpg');
    expect(jpegName('board')).toBe('board.jpg');
    expect(jpegName('.png')).toBe('photo.jpg');
  });
});

describe('sending', () => {
  const upload = jest.fn();
  const remove = jest.fn();
  beforeEach(() => {
    upload.mockReset().mockResolvedValue({ error: null });
    remove.mockReset().mockResolvedValue({ error: null });
    (supabase.storage.from as jest.Mock).mockReturnValue({ upload, remove });
    (supabase.rpc as jest.Mock).mockReset().mockResolvedValue({ data: 'post-id', error: null });
  });

  it('uploads each file into the sender’s part of the group’s folder, then posts once', async () => {
    const progress = jest.fn();
    const photo = pending({ uri: 'file:///small.jpg', name: 'court.jpg', mimeType: 'image/jpeg', size: 300000, width: 1600, height: 1200 });
    const doc = pending({ uri: 'file:///plan.pdf', name: 'plan (v2).pdf', mimeType: 'application/pdf', size: 900000, width: undefined, height: undefined });
    await sendChatFiles('group-1', 'me-1', 'Tonight', [photo, doc], progress);
    expect(supabase.storage.from).toHaveBeenCalledWith('chat-files');
    expect(upload.mock.calls.map((c) => [c[0], c[2]])).toEqual([
      ['group-1/me-1/upload-id/court.jpg', { contentType: 'image/jpeg', upsert: false }],
      ['group-1/me-1/upload-id/plan _v2_.pdf', { contentType: 'application/pdf', upsert: false }],
    ]);
    expect(progress).toHaveBeenLastCalledWith(2, 2);
    expect(supabase.rpc).toHaveBeenCalledWith('post_chat_files', {
      p_group_id: 'group-1',
      p_body: 'Tonight',
      p_files: [
        { path: 'group-1/me-1/upload-id/court.jpg', name: 'court.jpg', content_type: 'image/jpeg', width: 1600, height: 1200 },
        { path: 'group-1/me-1/upload-id/plan _v2_.pdf', name: 'plan (v2).pdf', content_type: 'application/pdf', width: null, height: null },
      ],
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it('takes back what uploaded when the post is refused', async () => {
    (supabase.rpc as jest.Mock).mockResolvedValue({
      data: null,
      error: { message: 'Members under 18 can see files here but not send them' },
    });
    await expect(sendChatFiles('g', 'me', '', [pending({ mimeType: 'image/jpeg', size: 10 })])).rejects.toThrow(
      'Members under 18 can see files here but not send them',
    );
    expect(remove).toHaveBeenCalledWith(['g/me/upload-id/IMG_0001.HEIC.jpg']);
  });

  it('takes back the first file when the second fails to upload', async () => {
    upload.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: 'Payload too large' } });
    const a = pending({ name: 'a.jpg', mimeType: 'image/jpeg', size: 10 });
    const b = pending({ name: 'b.jpg', mimeType: 'image/jpeg', size: 10 });
    await expect(sendChatFiles('g', 'me', '', [a, b])).rejects.toThrow('b.jpg didn’t upload: Payload too large');
    expect(remove).toHaveBeenCalledWith(['g/me/upload-id/a.jpg']);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it('uploads nothing that breaks a rule', async () => {
    await expect(sendChatFiles('g', 'me', '', [])).rejects.toThrow('Choose a photo or file first.');
    const five = Array.from({ length: 5 }, () => pending({ mimeType: 'image/jpeg', size: 10 }));
    await expect(sendChatFiles('g', 'me', '', five)).rejects.toThrow('A post can have up to 4 photos or files.');
    await expect(
      sendChatFiles('g', 'me', '', [pending({ name: 'clip.mp4', mimeType: 'video/mp4', size: 10 })]),
    ).rejects.toThrow('clip.mp4 can’t be sent');
    await expect(
      sendChatFiles('g', 'me', '', [pending({ mimeType: 'image/jpeg', size: MAX_CHAT_FILE_BYTES + 1 })]),
    ).rejects.toThrow('Files can be up to 10 MB.');
    expect(upload).not.toHaveBeenCalled();
  });

  it('keeps file names safe for storage', () => {
    expect(safeFileName('../../etc/passwd')).toBe('.._.._etc_passwd');
    expect(safeFileName('Team photo 2026.jpg')).toBe('Team photo 2026.jpg');
    expect(safeFileName('')).toBe('file');
  });
});

describe('saving a file', () => {
  const createSignedUrl = jest.fn();
  beforeEach(() => {
    createSignedUrl.mockReset().mockResolvedValue({ data: { signedUrl: 'https://example.test/signed' }, error: null });
    (supabase.storage.from as jest.Mock).mockReturnValue({ createSignedUrl });
  });

  it('opens the share sheet on a phone (Save to Files, Save Image), then tidies the copy', async () => {
    await downloadChatFile(chatFile());
    expect(createSignedUrl).toHaveBeenCalledWith('g/me/u/plan.pdf', 60);
    expect(Sharing.shareAsync).toHaveBeenCalledWith('cache/plan.pdf', {
      mimeType: 'application/pdf',
      dialogTitle: 'plan.pdf',
    });
  });

  it('downloads on the web, under the file’s own name', async () => {
    const os = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const open = jest.fn();
    (globalThis as { window?: unknown }).window = { open };
    try {
      await downloadChatFile(chatFile());
      expect(createSignedUrl).toHaveBeenCalledWith('g/me/u/plan.pdf', 60, { download: 'plan.pdf' });
      expect(open).toHaveBeenCalledWith('https://example.test/signed', '_blank', 'noopener');
    } finally {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    }
  });

  it('says so when the link can’t be made', async () => {
    createSignedUrl.mockResolvedValue({ data: null, error: { message: 'Object not found' } });
    await expect(downloadChatFile(chatFile())).rejects.toThrow('That file couldn’t be downloaded. Try again.');
  });
});

describe('showing files', () => {
  it('groups files by post, in order', () => {
    const rows = [chatFile({ id: 'a' }), chatFile({ id: 'b', message_id: 'm2' }), chatFile({ id: 'c' })];
    const byPost = filesByPost(rows);
    expect(byPost.get('m1')!.map((f) => f.id)).toEqual(['a', 'c']);
    expect(byPost.get('m2')!.map((f) => f.id)).toEqual(['b']);
  });

  it('hides "Sent a photo" when the photo shows, and keeps a post’s own words', () => {
    expect(showPostText(undefined)).toBe(true);
    expect(showPostText([])).toBe(true);
    expect(showPostText([chatFile({ auto_text: true })])).toBe(false);
    expect(showPostText([chatFile({ auto_text: false })])).toBe(true);
  });

  it('draws one photo in its own shape, within the bubble', () => {
    expect(photoTileSize({ width: 1600, height: 1200 }, 240)).toEqual({ width: 240, height: 180 });
    expect(photoTileSize({ width: 1200, height: 1600 }, 240)).toEqual({ width: 195, height: 260 });
    // A size not known yet draws as 4:3.
    expect(photoTileSize({ width: null, height: null }, 240)).toEqual({ width: 240, height: 180 });
  });

  it('labels sizes and kinds', () => {
    expect(fileSizeLabel(900)).toBe('900 bytes');
    expect(fileSizeLabel(350_000)).toBe('342 KB');
    expect(fileSizeLabel(2_500_000)).toBe('2.4 MB');
    expect(fileSizeLabel(MAX_CHAT_FILE_BYTES)).toBe('10 MB');
    expect(fileKindLabel('image/jpeg')).toBe('Photo');
    expect(fileKindLabel('application/pdf')).toBe('PDF');
    expect(fileKindLabel('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe('Word');
    expect(fileKindLabel('application/vnd.ms-excel')).toBe('Excel');
    expect(fileKindLabel('application/vnd.openxmlformats-officedocument.presentationml.presentation')).toBe('PowerPoint');
    expect(fileKindLabel('text/csv')).toBe('CSV');
    expect(fileKindLabel('text/plain')).toBe('Text');
  });

  it('gives each kind a few capitals for the small square beside a file’s name', () => {
    expect(fileBadge('application/pdf')).toBe('PDF');
    expect(fileBadge('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe('DOC');
    expect(fileBadge('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')).toBe('XLS');
    expect(fileBadge('application/vnd.openxmlformats-officedocument.presentationml.presentation')).toBe('PPT');
    expect(fileBadge('text/csv')).toBe('CSV');
    expect(fileBadge('text/plain')).toBe('TXT');
    expect(fileBadge('image/jpeg')).toBe('JPG');
    // Every kind a post can carry has one, at most four capitals wide.
    for (const type of CHAT_FILE_TYPES) expect(fileBadge(type)).toMatch(/^[A-Z]{3,4}$/);
  });

  it('says why a member can’t add files, where it’s an under-18 rule', () => {
    expect(fileStatusNote('under_18')).toBe('Files and photos are off in groups with members under 18.');
    expect(fileStatusNote('see_under_18')).toMatch(/members under 18 can’t send them/);
    for (const s of ['send', 'see', 'off', null] as const) expect(fileStatusNote(s)).toBeNull();
  });
});

describe('the under-18 choice', () => {
  it('offers the three choices the database takes, leaving groups with under 18s out by default', () => {
    expect(UNDER_18_FILE_CHOICES.map((c) => c.value)).toEqual(['left_out', 'see_only', 'send']);
    expect(migration).toContain("check (chat_files_under_18 in ('left_out', 'see_only', 'send'))");
    expect(migration).toContain("add column if not exists chat_files_under_18 text not null default 'left_out'");
    expect(migration).toContain('add column if not exists chat_files boolean not null default false');
  });
});

describe('checking a file is what it says (cyber risks, Matt, 9 December 2026)', () => {
  const bytes = (text: string) => new TextEncoder().encode(text);
  const word = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  it('knows each kind by its first bytes', () => {
    expect(contentMatchesType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg')).toBe(true);
    expect(contentMatchesType(bytes('%PDF-1.7'), 'application/pdf')).toBe(true);
    expect(contentMatchesType(bytes('PK\u0003\u0004'), word)).toBe(true);
    expect(contentMatchesType(bytes('Bus leaves at 7:30'), 'text/plain')).toBe(true);
    expect(contentMatchesType(bytes('\ufeffName,Number\n'), 'text/csv')).toBe(true);
  });

  it('catches programs, web pages and pictures dressed up as something else', () => {
    expect(contentMatchesType(bytes('MZ\u0090'), 'application/pdf')).toBe(false);
    expect(contentMatchesType(bytes('<html><script>'), 'application/pdf')).toBe(false);
    expect(contentMatchesType(bytes('%PDF-1.7'), word)).toBe(false);
    expect(contentMatchesType(bytes('  <!DOCTYPE html>'), 'text/plain')).toBe(false);
    expect(contentMatchesType(bytes('<svg xmlns='), 'text/plain')).toBe(false);
    expect(contentMatchesType(bytes('MZ program'), 'text/plain')).toBe(false);
    expect(contentMatchesType(new Uint8Array([0x7f, 0x45, 0x4c, 0x46]), 'text/csv')).toBe(false);
    expect(contentMatchesType(new Uint8Array([0x41, 0x00, 0x42]), 'text/plain')).toBe(false);
    expect(contentMatchesType(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), 'image/jpeg')).toBe(false);
    expect(contentMatchesType(bytes('%PDF-1.7'), 'text/html')).toBe(false);
    expect(contentMatchesType(new Uint8Array(), 'application/pdf')).toBe(false);
  });

  it('names every file with its kind’s extension', () => {
    expect(nameForType('plan.pdf', 'application/pdf')).toBe('plan.pdf');
    expect(nameForType('Plan.PDF', 'application/pdf')).toBe('Plan.PDF');
    expect(nameForType('plan.pdf.exe', 'application/pdf')).toBe('plan.pdf.exe.pdf');
    expect(nameForType('drill.html', 'application/pdf')).toBe('drill.html.pdf');
    expect(nameForType('notes', 'text/plain')).toBe('notes.txt');
    expect(nameForType('court.jpeg', 'image/jpeg')).toBe('court.jpeg');
  });

  it('gets a document ready only when its bytes match', async () => {
    mockHeaders['file:///plan.pdf'] = '%PDF-1.4';
    mockHeaders['file:///fake.pdf'] = '<html>';
    const real = await prepareChatFile(pending({ uri: 'file:///plan.pdf', name: 'plan.pdf', mimeType: 'application/pdf', size: 1000 }));
    expect(real.problem).toBeNull();
    expect(real.file?.name).toBe('plan.pdf');
    const fake = await prepareChatFile(pending({ uri: 'file:///fake.pdf', name: 'fake.pdf', mimeType: 'application/pdf', size: 1000 }));
    expect(fake).toEqual({ file: null, problem: 'fake.pdf isn’t really a PDF file, so it can’t be sent.' });
    const old = await prepareChatFile(pending({ uri: 'file:///old.doc', name: 'old.doc', mimeType: 'application/msword', size: 1000 }));
    expect(old.problem).toMatch(/can’t be sent/);
  });

  it('redraws a photo, then checks the new JPEG', async () => {
    mockHeaders['file:///redrawn.jpg'] = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    (ImageManipulator.manipulate as jest.Mock).mockReturnValue({
      resize: jest.fn(),
      renderAsync: jest.fn(async () => ({
        saveAsync: jest.fn(async () => ({ uri: 'file:///redrawn.jpg', width: 1600, height: 1200 })),
      })),
    });
    const ready = await prepareChatFile(pending());
    expect(ready.problem).toBeNull();
    expect(ready.file).toMatchObject({ uri: 'file:///redrawn.jpg', name: 'IMG_0001.jpg', mimeType: 'image/jpeg' });
  });

  it('refuses a photo that can’t be redrawn', async () => {
    (ImageManipulator.manipulate as jest.Mock).mockImplementation(() => {
      throw new Error('broken');
    });
    expect(await prepareChatFile(pending())).toEqual({
      file: null,
      problem: 'IMG_0001.HEIC couldn’t be got ready to send. Try another photo.',
    });
  });
});
