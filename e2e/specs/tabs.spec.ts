// The tab bar: Today, Calendar, Messages and a button for each of the
// member's hubs, with Me opened from beside their name on Today, in the real
// web build. Which tabs each role has is covered role by role in
// src/__tests__/home-by-role.test.tsx; this checks the bar itself works.
import { openApp, openTab, tab, type Tab } from '../support/app';
import { openSquad, samplePeople } from '../support/people';
import { expect, test } from '../support/test';

const ALL_TABS: Tab[] = ['Today', 'Calendar', 'Messages', 'Team', 'Family', 'Club', 'Me'];

/** Each label in the bar shows whole: none is cut short with an ellipsis. */
async function expectWholeLabels(page: Parameters<typeof tab>[0], names: Tab[]) {
  for (const name of names) {
    const label = tab(page, name).getByText(name, { exact: true });
    await expect(label).toBeInViewport();
    const cut = await label.evaluate(
      (e) => e.scrollWidth > Math.ceil(e.getBoundingClientRect().width),
    );
    expect(cut, `${name} is cut short`).toBe(false);
  }
}

/** The tabs showing in the bar, left to right. */
async function tabsShown(page: Parameters<typeof tab>[0]) {
  const shown: Tab[] = [];
  for (const name of ALL_TABS) {
    if ((await tab(page, name).count()) > 0 && (await tab(page, name).isVisible())) shown.push(name);
  }
  return shown;
}

test('a coach moves between Today and their Team hub from the tab bar, and opens Me from their name', async ({
  page,
}) => {
  const { coach } = samplePeople();
  await openApp(page, {
    me: coach,
    teams: [openSquad],
    memberships: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
  });

  await expect(page.getByText(`Hi ${coach.full_name.split(' ')[0]}`)).toBeVisible();
  expect(await tabsShown(page)).toEqual(['Today', 'Calendar', 'Messages', 'Team']);
  // Today says what needs them, or that nothing does. Raise a concern is at the top of every tab.
  await expect(page.getByText('You’re set for today')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Raise a concern' })).toBeVisible();

  await openTab(page, 'Team');
  await expect(page).toHaveURL(/\/team$/);
  // Their squad is on the tab itself: its name, not a card that opens another page.
  await expect(page.getByTestId('group-name')).toHaveText(openSquad.name);
  await expect(page.getByRole('button', { name: /^Attendance\. Take attendance/ })).toBeVisible();
  // The tab's own heading, with Raise a concern beside it.
  await expect(page.getByRole('heading', { name: 'Team', exact: true })).toBeVisible();

  // Me has no button in the bar: their name on Today opens it.
  await openTab(page, 'Today');
  await page.getByRole('button', { name: /^Me & Help\. Hi / }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole('button', { name: /^Your details/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  // A screen opened from a tab covers the bar and has its own way back.
  await page.getByRole('button', { name: /^Your details/ }).click();
  await expect(page).toHaveURL(/\/my-details$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/me$/);

  // Me leads back to Today.
  await page.getByRole('link', { name: 'Back to Today' }).click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  await expect(page.getByText(`Hi ${coach.full_name.split(' ')[0]}`)).toBeVisible();
});

test('a guest has Today and Calendar, and no Messages or hub', async ({ page }) => {
  const { guest } = samplePeople();
  await openApp(page, { me: guest });
  await expect(page.getByText(`Hi ${guest.full_name.split(' ')[0]}`)).toBeVisible();
  expect(await tabsShown(page)).toEqual(['Today', 'Calendar']);

  // A hub that isn't theirs, typed as an address, sends them back to Today.
  await page.goto('/club');
  await expect(page.getByText(`Hi ${guest.full_name.split(' ')[0]}`)).toBeVisible();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  await expect(page.getByRole('button', { name: /^(People|Club setup)/ })).toHaveCount(0);
});

test('a member waiting for approval keeps one screen, with no tab bar', async ({ page }) => {
  const { pending } = samplePeople();
  await openApp(page, {
    me: pending,
    handle: (req) => (req.rpc === 'my_verification_code' ? '123456' : undefined),
  });
  await expect(page.getByText('Waiting for approval', { exact: true })).toBeVisible();
  await expect(page.getByText('123 456')).toBeVisible();
  expect(await tabsShown(page)).toEqual([]);
  // Their account links stay on that screen.
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Raise a concern/ })).toBeVisible();

  for (const path of ['/me', '/team', '/calendar']) {
    await page.goto(path);
    await expect(page.getByText('Waiting for approval', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
  }
});

test('an admin who coaches has Team and Club side by side, even on the narrowest phone', async ({
  page,
}) => {
  const { admin } = samplePeople();
  await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page, {
    me: { ...admin, extra_roles: ['coach'] },
    teams: [openSquad],
    memberships: [
      {
        team_role: 'coach',
        coach_title: 'head_coach',
        selection: null,
        team: openSquad,
      },
    ],
  });

  await expect(page.getByText(`Hi ${admin.full_name.split(' ')[0]}`)).toBeVisible();
  expect(await tabsShown(page)).toEqual(['Today', 'Calendar', 'Messages', 'Team', 'Club']);
  // Every label shows whole, none cut short.
  await expectWholeLabels(page, ['Today', 'Calendar', 'Messages', 'Team', 'Club']);

  // One tap each way, with no switch at the top of either hub.
  await openTab(page, 'Club');
  await expect(page).toHaveURL(/\/club$/);
  // Team is the bar's own button only: no switch over the hub repeats it.
  await expect(page.getByRole('tab', { name: 'Team', exact: true })).toHaveCount(1);
  await openTab(page, 'Team');
  await expect(page).toHaveURL(/\/team$/);
  await expect(page.getByTestId('group-name')).toHaveText(openSquad.name);
});

test('someone with all three hubs has six buttons, every label whole on the narrowest phone', async ({
  page,
}) => {
  const { admin } = samplePeople();
  await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page, {
    me: { ...admin, extra_roles: ['coach', 'guardian'] },
    teams: [openSquad],
    memberships: [
      { team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad },
    ],
  });

  await expect(page.getByText(`Hi ${admin.full_name.split(' ')[0]}`)).toBeVisible();
  const six: Tab[] = ['Today', 'Calendar', 'Messages', 'Team', 'Family', 'Club'];
  expect(await tabsShown(page)).toEqual(six);
  await expectWholeLabels(page, six);
});
