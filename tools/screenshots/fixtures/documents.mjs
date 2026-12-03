// The in-app document viewer for injury proof. MODE=coach|committee|athlete, as in injuries.mjs.
// Needs pdf.js 3.11.174 (pdf.min.js, pdf.worker.min.js) from cdnjs in PDFJS_DIR when the browser can't reach cdnjs.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { handle as injuriesHandle, user } from './injuries.mjs';

export { user };
const here = path.dirname(fileURLToPath(import.meta.url));
const files = { jpg: ['clearance.jpg', 'image/jpeg'], pdf: ['clearance.pdf', 'application/pdf'] };

export function handle(req) {
  // createSignedUrl: answer with a link back to the same path.
  const sign = req.path.match(/^\/storage\/v1\/object\/sign\/(.+)$/);
  if (sign && req.method === 'POST') return { signedURL: `/object/sign/${sign[1]}?token=sample` };
  if (sign) {
    const [file, contentType] = files[sign[1].split('.').pop().toLowerCase()] ?? files.pdf;
    return { __file: path.join(here, 'documents', file), contentType };
  }
  return injuriesHandle(req);
}

export const staticRoutes = process.env.PDFJS_DIR
  ? { 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/': process.env.PDFJS_DIR }
  : {};

const doc = (file, name) =>
  `/injuries/document?path=${encodeURIComponent(`00000000-0000-0000-0000-000000000011/00000000-0000-0000-0000-000000000802/${file}`)}&name=${encodeURIComponent(name)}`;

export const shots = [
  { name: 'document-photo', path: doc('1759900000000-Clearance letter.jpg', 'Clearance letter.jpg'), wait: 3500 },
  { name: 'document-photo-zoomed', path: doc('1759900000000-Clearance letter.jpg', 'Clearance letter.jpg'), wait: 3500, dblclick: [195, 380] },
  { name: 'document-pdf', path: doc('1759900000000-Clearance letter.pdf', 'Clearance letter.pdf'), wait: 5000 },
];
