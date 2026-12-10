// The AI connector's approval page (web/connect/index.html; docs/specs/ai-connector.md,
// AI-9). GitHub Pages and the club's Supabase are both answered here: the page is
// served at its real address, as Pages' 404.html serves it for every club.
import { expect, test, type Page } from '@playwright/test';

const ref = 'abcdefghijklmnopqrst';
const api = `https://${ref}.supabase.co`;
const site = 'https://zapheus-runplaywin.github.io/FirstPassHQ';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

// tools: what ai_connector_access says the member's assistant may ask; 'old'
// is a club whose database has only the admin pilot's admin_ai_connector.
type Club = { tools?: 'all' | 'reports' | 'none'; old?: boolean; admin?: boolean; on?: boolean; signedIn?: boolean };

/** Each sign-out the page asked the club for, by scope. */
let logouts: string[] = [];

async function openPage(page: Page, address: string, club: Club = {}) {
  const consent: string[] = [];
  logouts = [];
  // web/connect, from e2e/specs.
  const dir = `${test.info().project.testDir}/../../web/connect`;
  await page.route('https://zapheus-runplaywin.github.io/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/FirstPassHQ/connect/supabase.js') {
      return route.fulfill({ path: `${dir}/supabase.js`, contentType: 'text/javascript' });
    }
    if (url.pathname === '/back-to-assistant') return route.fulfill({ body: 'back' });
    return route.fulfill({ status: 404, path: `${dir}/index.html`, contentType: 'text/html' });
  });
  await page.route(`${api}/**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/functions/v1/hq-mcp/connect-config') {
      return route.fulfill({ headers: cors, json: { supabaseUrl: api, anonKey: 'public-key' } });
    }
    if (url.pathname === '/auth/v1/oauth/authorizations/123') {
      return route.fulfill({
        headers: cors,
        json: {
          authorization_id: '123',
          redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
          client: { id: 'c', name: 'Claude', uri: '', logo_uri: '' },
          user: { id: 'u', email: 'alex.admin@example.com' },
          scope: '',
        },
      });
    }
    if (url.pathname === '/auth/v1/oauth/authorizations/123/consent') {
      consent.push(request.postData() ?? '');
      return route.fulfill({ headers: cors, json: { redirect_url: 'https://zapheus-runplaywin.github.io/back-to-assistant' } });
    }
    if (url.pathname === '/auth/v1/logout') {
      logouts.push(url.searchParams.get('scope') ?? 'global');
      return route.fulfill({ status: 204, headers: cors });
    }
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
      const body = JSON.parse(request.postData() ?? '{}');
      if (body.password !== 'right') {
        return route.fulfill({ status: 400, headers: cors, json: { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' } });
      }
      const expires = Math.floor(Date.now() / 1000) + 3600;
      return route.fulfill({
        headers: cors,
        json: {
          access_token: 'token', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, expires_at: expires,
          user: { id: 'u', email: body.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} },
        },
      });
    }
    if (url.pathname === '/rest/v1/rpc/ai_connector_access') {
      if (club.old) {
        return route.fulfill({ status: 404, headers: cors, json: { code: 'PGRST202', message: 'Could not find the function' } });
      }
      const tools = club.tools ?? 'all';
      return route.fulfill({ headers: cors, json: { tools, on: tools === 'none' ? null : club.on !== false } });
    }
    if (url.pathname === '/rest/v1/rpc/admin_ai_connector') {
      return club.admin === false
        ? route.fulfill({ status: 403, headers: cors, json: { code: '42501', message: 'Only admins can see this' } })
        : route.fulfill({ headers: cors, json: { on: club.on !== false } });
    }
    return route.fulfill({ status: 404, headers: cors, json: {} });
  });
  if (club.signedIn) {
    await page.addInitScript((key) => {
      const expires = Math.floor(Date.now() / 1000) + 3600;
      localStorage.setItem(key, JSON.stringify({
        access_token: 'token', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, expires_at: expires,
        user: { id: 'u', email: 'alex.admin@example.com' },
      }));
    }, `sb-${ref}-auth-token`);
  }
  await page.goto(site + address);
  return consent;
}

test('any other address on the site says page not found', async ({ page }) => {
  await openPage(page, '/guides/nothing-here.html');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('opened without a request, it says to start from the assistant', async ({ page }) => {
  await openPage(page, `/connect/${ref}/`);
  await expect(page.getByText('Start from the assistant')).toBeVisible();
});

test('signed out, it offers the app’s own sign-ins', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`);
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue with Apple' })).toBeVisible();
});

test('a club that signs in with a password, such as the demo club, can sign in that way', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`);
  await page.getByText('Your club gave you an email and password').click();
  await page.getByPlaceholder('Email').fill('admin@demo.firstpass.example');
  await page.getByPlaceholder('Password').fill('wrong');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Couldn’t sign in: Invalid login credentials')).toBeVisible();
  await page.getByPlaceholder('Password').fill('right');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Claude wants to use FirstPass HQ as you, alex.admin@example.com.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeEnabled();
});

test('an admin sees who is asking and what it can do, and approving goes back to the assistant', async ({ page }) => {
  const consent = await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true });
  await expect(page.getByText('Claude wants to use FirstPass HQ as you, alex.admin@example.com.')).toBeVisible();
  await expect(page.getByText('anything about a member under 18')).toBeVisible();
  await expect(page.locator('#back')).toHaveText('claude.ai');
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page).toHaveURL(/back-to-assistant$/);
  expect(consent).toEqual([JSON.stringify({ action: 'approve' })]);
});

test('an admin can deny', async ({ page }) => {
  const consent = await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true });
  await expect(page.getByText('Claude wants to use FirstPass HQ')).toBeVisible();
  await page.getByRole('button', { name: 'Deny' }).click();
  await expect(page).toHaveURL(/back-to-assistant$/);
  expect(consent).toEqual([JSON.stringify({ action: 'deny' })]);
});

test('while the connector is off, the admin is told the assistant will be refused', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true, on: false });
  await expect(page.getByText('The AI connector is off.')).toBeVisible();
});

test('a committee member with a current check is told it reads the reports only, and can approve', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true, tools: 'reports' });
  await expect(page.getByText('read the reports you read in the app')).toBeVisible();
  await expect(page.getByText('the members list, join requests and approvals stay with admins')).toBeVisible();
  await expect(page.getByText('approve an adult')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeEnabled();
});

test('a club not yet updated still lets an admin approve', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true, old: true });
  await expect(page.getByText('Claude wants to use FirstPass HQ')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeEnabled();
  await expect(page.locator('#note')).toBeHidden();
});

test('a club not yet updated refuses anyone who isn’t an admin', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true, old: true, admin: false });
  await expect(page.getByRole('button', { name: 'Approve' })).toBeDisabled();
});

test('someone who may not connect can only deny', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true, tools: 'none' });
  await expect(page.getByText('Only an admin of this club, or a committee member with a current Working With Children Check, can connect an assistant.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Deny' })).toBeEnabled();
});

test('using a different account signs out of this browser only, so the member’s other assistants stay connected', async ({ page }) => {
  await openPage(page, `/connect/${ref}/?authorization_id=123`, { signedIn: true });
  await expect(page.getByText('Claude wants to use FirstPass HQ')).toBeVisible();
  await page.getByRole('button', { name: 'Use a different account' }).click();
  await expect(page.getByText('Signed out.')).toBeVisible();
  expect(logouts).toEqual(['local']);
});
