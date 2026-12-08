// The FirstPass HQ connector for AI assistants, admin pilot
// (docs/specs/ai-connector.md). An admin adds
//   https://<project>.supabase.co/functions/v1/hq-mcp
// to Claude or another assistant as a custom connector. The assistant is sent
// to the club's sign-in (Supabase's OAuth server), the admin signs in and
// approves it on the club's approval page, and from then on every call carries
// that admin's own sign-in.
//
// Deployed WITHOUT the gateway's JWT check by
// .github/workflows/hq-mcp-function.yml (only when someone presses Run
// workflow): a request with no sign-in must get this function's own 401,
// which tells the assistant where to sign in. Every call that reaches the
// database is checked there, with the admin's sign-in: this function holds no
// key but the project's public one, and never the service key.
//
// The logic is in mcp.ts, which Jest tests; this file only wires it up.

import { handleMcp, restRpc } from './mcp.ts';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

Deno.serve((request) =>
  handleMcp(request, {
    supabaseUrl,
    anonKey,
    rpc: restRpc(supabaseUrl, anonKey),
    logger: console,
  }),
);
