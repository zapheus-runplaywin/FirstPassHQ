/**
 * Files and photos in chat groups (MSG-17), on a group's screen
 * (messages/group/[id]), a post opened on its own (messages/[id]) and a
 * safeguarding officer's message access (concerns/message-access/[id]).
 *
 * The database decides where files work and who sees them
 * (20261209300000_chat_files.sql, tested in supabase/tests/chat-files.sql);
 * these check what each screen does with its answers:
 * - no paperclip and no files asked for while files are off, or off in a
 *   group with a member under 18 (AGENTS.md, "No social media features for
 *   children");
 * - a member who may send them gets the paperclip, and a member under 18 who
 *   may only see them gets none, with a line saying why;
 * - photos show in the post, open full screen on a tap with Save, and a
 *   post's "Sent a photo" line is left out while its photo shows;
 * - files save (download) on a tap;
 * - picking a file and posting uploads it, then posts it;
 * - an officer under message access sees photos full screen with no Save.
 */
import * as DocumentPicker from 'expo-document-picker';
import { fireEvent, screen, within } from 'expo-router/testing-library';

import MessageAccessRequestScreen from '@/app/concerns/message-access/[id]';
import MessageScreen from '@/app/messages/[id]';
import ChatGroupScreen from '@/app/messages/group/[id]';
import type { ChatFile, ChatFileStatus } from '@/lib/chat-files';
import type { ChatGroup, ChatPost } from '@/lib/chat-groups';
import { supabase } from '@/lib/supabase';

import { openScreen, resetClub, setClubFeatures, settle, TEAM, type PersonaName } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () =>
  jest.requireActual('./helpers/harness').clubChoiceModuleMock(),
);
jest.mock('@/constants/club', () => jest.requireActual('./helpers/harness').constantsClubMock());
jest.mock('@/lib/push', () => ({
  usePushNotifications: jest.fn(),
  useTodoNotifications: jest.fn(() => ({ on: true, permission: 'granted', save: jest.fn() })),
  useMessageNotifications: jest.fn(() => ({ settings: { messages: true, chat: true }, save: jest.fn() })),
  openNotificationSettings: jest.fn(),
  unregisterForPush: jest.fn(async () => {}),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/global.css', () => ({}));
// The pinch-to-zoom photo has its own tests (zoomable-image.test.tsx).
jest.mock('@/components/zoomable-image', () => {
  const { View } = jest.requireActual('react-native');
  return { ZoomableImage: ({ label }: { label: string }) => <View accessibilityLabel={`Zoomable ${label}`} /> };
});
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
}));
jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'upload-id') }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    size = 1000;
    constructor(...parts: unknown[]) {
      this.uri = parts.map(String).join('/');
    }
    async arrayBuffer() {
      return new ArrayBuffer(8);
    }
    // The first bytes of a picked file: a real PDF, unless it's the web page
    // renamed as one.
    open() {
      const uri = this.uri;
      return {
        readBytes: async () =>
          new TextEncoder().encode(uri.includes('fake') ? '<html><script>' : '%PDF-1.7\n'),
        close() {},
      };
    }
    delete() {}
    static downloadFileAsync = jest.fn(async (_url: string, destination: File) => destination);
  }
  return { File, FileMode: { ReadOnly: 'r' }, Paths: { cache: 'cache' } };
});

const rpcCalls = (name: string) =>
  ((supabase.rpc as jest.Mock).mock.calls as [string, Record<string, unknown>][])
    .filter(([n]) => n === name)
    .map(([, args]) => args);

beforeEach(() => {
  resetClub();
  setClubFeatures({ chatGroups: true });
  (supabase.rpc as jest.Mock).mockClear();
});

const GROUP: ChatGroup = {
  id: 'g-staff',
  kind: 'team_staff',
  name: `${TEAM.name} coaches and managers`,
  team_id: TEAM.id,
  is_member: true,
  can_post: true,
  read_only_reason: null,
  can_remove: false,
  member_count: 3,
  hidden: false,
  unread_count: 0,
  last_post_at: '2026-11-24T07:00:00Z',
  last_post: 'Sent a photo and a file',
  last_sender: 'Sample coach',
};

const POST: ChatPost = {
  id: 'p1',
  sender_id: 'coach',
  sender_name: 'Sample coach',
  body: 'Sent a photo and a file',
  created_at: '2026-11-24T07:00:00Z',
  mine: false,
  body_removed: false,
  removed_by_name: null,
  read_count: null,
  recipient_count: null,
};

const FILES: ChatFile[] = [
  {
    id: 'f1',
    message_id: 'p1',
    path: 'g-staff/coach/u1/court.jpg',
    name: 'court.jpg',
    content_type: 'image/jpeg',
    size_bytes: 320_000,
    width: 1600,
    height: 1200,
    auto_text: true,
  },
  {
    id: 'f2',
    message_id: 'p1',
    path: 'g-staff/coach/u2/plan.pdf',
    name: 'plan.pdf',
    content_type: 'application/pdf',
    size_bytes: 900_000,
    width: null,
    height: null,
    auto_text: true,
  },
];

async function openGroup(
  who: PersonaName,
  status: ChatFileStatus,
  extra: { group?: Partial<ChatGroup>; files?: ChatFile[] } = {},
) {
  await openScreen(
    who,
    { 'messages/group/[id]': ChatGroupScreen },
    `/messages/group/${GROUP.id}`,
    {},
    {
      rpcs: {
        my_chat_groups: [{ ...GROUP, ...extra.group }],
        chat_group_posts: [POST],
        chat_group_members: [],
        chat_group_file_status: status,
        chat_post_files: extra.files ?? FILES,
      },
    },
  );
}

describe('a group’s screen', () => {
  it('offers and asks for no files while they’re off', async () => {
    await openGroup('coach', 'off');
    expect(rpcCalls('chat_post_files')).toHaveLength(0);
    expect(screen.queryByLabelText('Add a photo or file')).toBeNull();
    // The post's own line shows when no photo does.
    expect(screen.getByText('Sent a photo and a file')).toBeTruthy();
  });

  it('offers none in a group with a member under 18, and says why', async () => {
    await openGroup('coach', 'under_18');
    expect(rpcCalls('chat_post_files')).toHaveLength(0);
    expect(screen.queryByLabelText('Add a photo or file')).toBeNull();
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(screen.getByText('Files and photos are off in groups with members under 18.')).toBeTruthy();
  });

  it('shows a post’s photo and file, leaving out its "Sent a photo" line', async () => {
    await openGroup('coach', 'send');
    expect(rpcCalls('chat_post_files')[0]).toEqual({ p_message_ids: ['p1'] });
    expect(screen.getByLabelText('Photo court.jpg. Opens full screen')).toBeTruthy();
    expect(screen.getByLabelText('Download plan.pdf, PDF, 879 KB')).toBeTruthy();
    expect(screen.queryByText('Sent a photo and a file')).toBeNull();
  });

  it('opens a photo full screen on a tap, with Save and Close', async () => {
    await openGroup('coach', 'send');
    await fireEvent.press(screen.getByLabelText('Photo court.jpg. Opens full screen'));
    await settle();
    expect(screen.getByLabelText('Save')).toBeTruthy();
    expect(screen.getByLabelText('Zoomable court.jpg')).toBeTruthy();
    expect(screen.getByText('Pinch to zoom. Double-tap to zoom in or back out.')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Close'));
    await settle();
    expect(screen.queryByLabelText('Save')).toBeNull();
  });

  it('gives a member who may send files the paperclip, with photos, camera and files', async () => {
    await openGroup('coach', 'send');
    await fireEvent.press(screen.getByLabelText('Add a photo or file'));
    expect(screen.getByText('Photos')).toBeTruthy();
    expect(screen.getByText('Camera')).toBeTruthy();
    expect(screen.getByText('File')).toBeTruthy();
  });

  it('shows a post’s file as a tile with its kind in a square, and its name and size', async () => {
    await openGroup('coach', 'send');
    const tile = within(screen.getByLabelText('Download plan.pdf, PDF, 879 KB'));
    expect(tile.getByText('PDF')).toBeTruthy();
    expect(tile.getByText('plan.pdf')).toBeTruthy();
  });

  it('shows what is waiting to go inside the box: a file as a chip with its kind, each with a way to take it off', async () => {
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///drills.pdf', name: 'drills.pdf', mimeType: 'application/pdf', size: 52_000 }],
    });
    await openGroup('coach', 'send', { files: [] });
    await fireEvent.press(screen.getByLabelText('Add a photo or file'));
    await fireEvent.press(screen.getByText('File'));
    await settle();
    const waiting = within(screen.getByLabelText('Files to send'));
    expect(waiting.getByText('PDF')).toBeTruthy();
    expect(waiting.getByText('drills.pdf')).toBeTruthy();
    // The choices close once something is picked, and the box asks for words to go with it.
    expect(screen.queryByText('Photos')).toBeNull();
    expect(screen.getByPlaceholderText('Add a message (optional)')).toBeTruthy();
    await fireEvent.press(waiting.getByLabelText('Take off drills.pdf'));
    expect(screen.queryByLabelText('Files to send')).toBeNull();
    expect(screen.getByPlaceholderText('Write a message')).toBeTruthy();
  });

  it('turns the plus into a close while its choices are open', async () => {
    await openGroup('coach', 'send');
    const plus = () => screen.getByLabelText('Add a photo or file');
    expect(plus().props.accessibilityState).toMatchObject({ expanded: false });
    await fireEvent.press(plus());
    expect(plus().props.accessibilityState).toMatchObject({ expanded: true });
    await fireEvent.press(plus());
    expect(screen.queryByText('Photos')).toBeNull();
  });

  it('gives a member under 18 who may only see files no paperclip, and says why', async () => {
    await openGroup('athlete', 'see_under_18');
    expect(screen.getByLabelText('Photo court.jpg. Opens full screen')).toBeTruthy();
    expect(screen.queryByLabelText('Add a photo or file')).toBeNull();
    await fireEvent.press(screen.getByLabelText(/About this group$/));
    expect(
      screen.getByText('You can see files and photos here, but members under 18 can’t send them.'),
    ).toBeTruthy();
  });

  it('uploads a picked file into the member’s part of the group’s folder, then posts it', async () => {
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///drills.pdf', name: 'drills.pdf', mimeType: 'application/pdf', size: 52_000 }],
    });
    await openGroup('coach', 'send', { files: [] });
    const upload = jest.fn(async () => ({ error: null }));
    const remove = jest.fn(async () => ({ error: null }));
    (supabase.storage.from as jest.Mock).mockImplementation(() => ({
      upload,
      remove,
      createSignedUrls: async () => ({ data: [], error: null }),
    }));
    await fireEvent.press(screen.getByLabelText('Add a photo or file'));
    await fireEvent.press(screen.getByText('File'));
    await settle();
    expect(screen.getByLabelText('Take off drills.pdf')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Post'));
    await settle();
    expect(upload).toHaveBeenCalledTimes(1);
    expect((upload.mock.calls[0] as unknown[])[0]).toMatch(/^g-staff\/.+\/upload-id\/drills\.pdf$/);
    expect(rpcCalls('post_chat_files')).toEqual([
      {
        p_group_id: 'g-staff',
        p_body: '',
        p_files: [
          {
            path: (upload.mock.calls[0] as unknown[])[0],
            name: 'drills.pdf',
            content_type: 'application/pdf',
            width: null,
            height: null,
          },
        ],
      },
    ]);
    expect(rpcCalls('post_to_chat_group')).toHaveLength(0);
    expect(screen.queryByLabelText('Take off drills.pdf')).toBeNull();
  });

  it('refuses a file over 10 MB before anything uploads', async () => {
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///big.pdf', name: 'big.pdf', mimeType: 'application/pdf', size: 11 * 1024 * 1024 }],
    });
    await openGroup('coach', 'send', { files: [] });
    await fireEvent.press(screen.getByLabelText('Add a photo or file'));
    await fireEvent.press(screen.getByText('File'));
    await settle();
    expect(screen.getByText('big.pdf is 11 MB. Files can be up to 10 MB.')).toBeTruthy();
    expect(screen.queryByLabelText('Take off big.pdf')).toBeNull();
  });

  it('refuses a web page renamed as a PDF before anything uploads', async () => {
    (DocumentPicker.getDocumentAsync as jest.Mock).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///fake.pdf', name: 'fake.pdf', mimeType: 'application/pdf', size: 900 }],
    });
    await openGroup('coach', 'send', { files: [] });
    await fireEvent.press(screen.getByLabelText('Add a photo or file'));
    await fireEvent.press(screen.getByText('File'));
    await settle();
    expect(screen.getByText('fake.pdf isn’t really a PDF file, so it can’t be sent.')).toBeTruthy();
    expect(screen.queryByLabelText('Take off fake.pdf')).toBeNull();
  });
});

describe('a post opened on its own', () => {
  it('shows its photo and file, for a parent’s copy too', async () => {
    await openScreen(
      'guardian',
      { 'messages/[id]': MessageScreen },
      '/messages/p1',
      {
        messages: [
          {
            id: 'p1',
            sender_id: 'coach',
            sender_name: 'Sample coach',
            body: 'Sent a photo and a file',
            audience: 'chat',
            audience_label: GROUP.name,
            created_at: '2026-11-24T07:00:00Z',
          },
        ],
      },
      { rpcs: { chat_post_files: FILES } },
    );
    expect(rpcCalls('chat_post_files')).toEqual([{ p_message_ids: ['p1'] }]);
    expect(screen.getByLabelText('Photo court.jpg. Opens full screen')).toBeTruthy();
    expect(screen.getByLabelText('Download plan.pdf, PDF, 879 KB')).toBeTruthy();
  });
});

describe('a safeguarding officer’s message access', () => {
  it('shows an opened post’s photo full screen with no Save, and its PDF in the app', async () => {
    await openScreen(
      'admin',
      { 'concerns/message-access/[id]': MessageAccessRequestScreen },
      '/concerns/message-access/r1',
      {},
      {
        rpcs: {
          message_access_requests: [
            {
              id: 'r1',
              reference: 'R-0001',
              concern_reference: 'C-0001',
              concern_open: true,
              subject_name: 'Jordan Sample',
              subject_link: 'about',
              from_date: '2026-11-01',
              to_date: '2026-11-30',
              requested_by_name: 'Casey Coach',
              requested_post: 'child_safety_officer',
              created_at: '2026-11-25T00:00:00Z',
              reason: 'Check the photos Jordan sent',
              status: 'approved',
              decided_by_name: 'Alex Admin',
              decided_at: '2026-11-25T01:00:00Z',
              decision_note: 'Approved to check',
              access_expires_at: '2099-01-01T00:00:00Z',
              mine: true,
              can_decide: false,
            },
          ],
          message_access_log: [],
          accessed_messages: [
            {
              message_id: 'p1',
              created_at: '2026-11-24T07:00:00Z',
              sender_name: 'Jordan Sample',
              sent_by_member: true,
              audience: 'chat',
              audience_role: null,
              audience_label: GROUP.name,
              member_read_at: null,
              member_archived_at: null,
              text_removed: false,
            },
          ],
          open_accessed_message: [{ message_id: 'p1', body: 'Sent a photo and a file' }],
          accessed_message_files: FILES,
        },
      },
    );
    const show = screen.queryByText(/Show the messages|Show messages/);
    if (show) {
      await fireEvent.press(show);
      await settle();
    }
    await fireEvent.press(screen.getByText('Tap to read'));
    await settle();
    expect(rpcCalls('accessed_message_files')).toEqual([{ p_request_id: 'r1', p_message_id: 'p1' }]);
    await fireEvent.press(screen.getByLabelText('Photo court.jpg. Opens full screen'));
    await settle();
    expect(screen.getByLabelText('Close')).toBeTruthy();
    expect(screen.queryByLabelText('Save')).toBeNull();
    expect(screen.getByLabelText('Open plan.pdf, PDF, 879 KB')).toBeTruthy();
  });
});
