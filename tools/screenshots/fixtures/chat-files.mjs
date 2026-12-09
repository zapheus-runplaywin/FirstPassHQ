// Files and photos in chat groups (HQ 20261209300000_chat_files.sql, Matt 2026-12-09), from
// chat-reactions.mjs. MODE=coach|admin.
//   coach: the 17 & Under Squad coaches and managers group (adults only) with a drill photo and a
//     PDF in posts (chat-files.png), the photo opened full screen with Save and Close
//     (chat-photo-viewer.png), and the paperclip open with Photos, Camera and File
//     (chat-files-attach.png).
//   admin: Club setup > Chat groups with the Files and photos card (admin-chat-files.png).
// Sample people only. Dates are relative to today.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { handle as reactionsHandle, user } from './chat-reactions.mjs';
import { thunderProfile } from './thunder-club.mjs';

export { user };
const here = path.dirname(fileURLToPath(import.meta.url));
const mode = process.env.MODE ?? 'coach';
export const clubProfile = { ...thunderProfile, features: { chatGroups: true } };

const uuid = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const group = uuid(702);
const files = [
  {
    id: uuid(901), message_id: uuid(812), path: `${group}/${uuid(2)}/${uuid(951)}/court-drill.jpg`,
    name: 'court-drill.jpg', content_type: 'image/jpeg', size_bytes: 82775, width: 1600, height: 1200, auto_text: false,
  },
  {
    id: uuid(902), message_id: uuid(814), path: `${group}/${uuid(6)}/${uuid(952)}/Duty roster.pdf`,
    name: 'Duty roster.pdf', content_type: 'application/pdf', size_bytes: 184_320, width: null, height: null, auto_text: true,
  },
];
const served = { jpg: ['court-drill.jpg', 'image/jpeg'], pdf: ['clearance.pdf', 'application/pdf'] };

export function handle(req) {
  // createSignedUrls (many paths) and createSignedUrl (one path): links back to the same path.
  if (req.path === '/storage/v1/object/sign/chat-files' && req.method === 'POST') {
    return (req.body?.paths ?? []).map((p) => ({ path: p, signedURL: `/object/sign/chat-files/${encodeURI(p)}?token=sample`, error: null }));
  }
  const sign = req.path.match(/^\/storage\/v1\/object\/sign\/chat-files\/(.+)$/);
  if (sign && req.method === 'POST') return { signedURL: `/object/sign/chat-files/${sign[1]}?token=sample` };
  if (sign) {
    const [file, contentType] = served[sign[1].split('.').pop().toLowerCase()] ?? served.pdf;
    return { __file: path.join(here, 'documents', file), contentType };
  }
  const table = req.path.replace('/rest/v1/', '');
  if (table === 'rpc/chat_group_file_status') return 'send';
  if (table === 'rpc/chat_post_files') return files;
  if (table === 'rpc/chat_files_settings') return [{ files_on: true, under_18: 'left_out' }];
  if (table === 'rpc/chat_group_posts') {
    // Dee's roster post had no words: the app shows the file instead of "Sent a file".
    return reactionsHandle(req).map((p) => (p.id === uuid(814) ? { ...p, body: 'Sent a file' } : p));
  }
  return reactionsHandle(req);
}

export const shots = {
  coach: [
    { name: 'chat-files', path: `/messages/group/${group}`, height: 700, cachedClub: true, wait: 3000 },
    { name: 'chat-photo-viewer', path: `/messages/group/${group}`, height: 700, cachedClub: true, wait: 3000, then: { press: ['Photo court-drill.jpg. Opens full screen'] }, settle: 1500 },
    { name: 'chat-files-attach', path: `/messages/group/${group}`, height: 700, cachedClub: true, wait: 3000, then: { press: ['Add a photo or file'] } },
  ],
  admin: [
    { name: 'admin-chat-files', path: '/admin/chat-groups', height: 2200, cachedClub: true, wait: 2500 },
  ],
}[mode];
