import { openApp, openTab } from '../support/app';
import { eq } from '../support/fake-supabase';
import { openSquad, openSquadAthletes, samplePeople, TODAY, uuid } from '../support/people';
import { expect, test } from '../support/test';

test('a coach takes attendance for their squad', async ({ page }) => {
  const { coach } = samplePeople();
  const sessionId = uuid(701);
  let saved: { name: string; held_at: string; marks: { profile_id: string; present: boolean }[] } | null = null;

  const backend = await openApp(page, {
    me: coach,
    teams: [openSquad],
    memberships: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
    handle: (req) => {
      if (req.rpc === 'attendance_roster') return openSquadAthletes;
      if (req.rpc === 'save_attendance') {
        saved = { name: req.body.p_name, held_at: req.body.p_held_at, marks: req.body.p_marks };
        return sessionId;
      }
      if (req.rpc === 'attendance_sessions_list') {
        const session = saved && {
          id: sessionId,
          team_id: openSquad.id,
          team_name: openSquad.name,
          name: saved.name,
          held_at: saved.held_at,
          taken_by_name: coach.full_name,
          present_count: saved.marks.filter((m) => m.present).length,
          marked_count: saved.marks.length,
          can_edit: true,
        };
        return eq(req.params, 'id') ? (session ?? undefined) : session ? [session] : [];
      }
      if (req.rpc === 'attendance_register') {
        return (saved?.marks ?? []).map((m) => ({
          ...m,
          full_name: openSquadAthletes.find((a) => a.profile_id === m.profile_id)?.full_name,
        }));
      }
      return undefined;
    },
  });

  await expect(page.getByText(`Hi ${coach.full_name.split(' ')[0]}`)).toBeVisible();
  await openTab(page, 'Team');
  await page.getByRole('button', { name: /^Attendance\. Take attendance/ }).click();
  await page.getByRole('button', { name: 'Take attendance', exact: true }).click();

  // Their one squad is chosen for them, and its athletes are listed unmarked.
  await expect(page.getByText('0 of 3 present', { exact: true })).toBeVisible();
  await expect(page.getByText('3 to mark')).toBeVisible();
  // The squad's athletes on the session's day (ATT-11).
  expect(backend.rpcCalls('attendance_roster')).toEqual([{ p_team_id: openSquad.id, p_held_at: TODAY.toISOString() }]);
  await page.getByPlaceholder('For example, Tuesday training').fill('Sunday skills session');

  // One Present and one Absent choice per athlete, in register order.
  const present = page.getByRole('radio', { name: /: Present$/ });
  const absent = page.getByRole('radio', { name: /: Absent$/ });
  await present.nth(0).click(); // Bo Tran
  await absent.nth(1).click(); // Kai Thompson
  await expect(page.getByText('1 of 3 present', { exact: true })).toBeVisible();
  await expect(page.getByText('1 to mark')).toBeVisible();
  await page.getByRole('button', { name: 'Mark rest present' }).click(); // Lena Ortiz
  await expect(page.getByText('2 of 3 present', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect.poll(() => backend.rpcCalls('save_attendance').length).toBe(1);
  expect(backend.rpcCalls('save_attendance')[0]).toEqual({
    p_session_id: null,
    p_team_id: openSquad.id,
    p_name: 'Sunday skills session',
    // No calendar event is on, so the session is held when the register was opened.
    p_held_at: TODAY.toISOString(),
    p_marks: [
      { profile_id: openSquadAthletes[0].profile_id, present: true },
      { profile_id: openSquadAthletes[1].profile_id, present: false },
      { profile_id: openSquadAthletes[2].profile_id, present: true },
    ],
    // Not linked to a calendar event (ATT-10).
    p_event_key: null,
  });

  // The saved session opens, showing who was there.
  await expect(page).toHaveURL(new RegExp(`/attendance/${sessionId}$`));
  await expect(page.getByText('2 of 3 present', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change attendance' })).toBeVisible();
});

test('an athlete reported away starts as Absent, and the coach marks the rest', async ({ page }) => {
  const { coach } = samplePeople();
  const [bo, kai, lena] = openSquadAthletes;

  const backend = await openApp(page, {
    me: coach,
    teams: [openSquad],
    memberships: [{ team_role: 'coach', coach_title: 'head_coach', selection: null, team: openSquad }],
    handle: (req) => {
      if (req.rpc === 'attendance_roster') return openSquadAthletes;
      if (req.rpc === 'absences_on') {
        return [{ profile_id: kai.profile_id, category: 'Illness', reason: null, from_day: '2026-01-01', to_day: '2099-01-01', reported_by_name: 'Sample Guardian' }];
      }
      if (req.rpc === 'save_attendance') return uuid(702);
      return undefined;
    },
  });

  await openTab(page, 'Team');
  await page.getByRole('button', { name: /^Attendance\. Take attendance/ }).click();
  await page.getByRole('button', { name: 'Take attendance', exact: true }).click();

  // Kai's absence was reported, so the register opens with Kai already Absent.
  await expect(page.getByText(/^1 athlete reported away is marked Absent for you\./)).toBeVisible();
  await expect(page.getByText('Away: Illness')).toBeVisible();
  await expect(page.getByText('0 of 3 present', { exact: true })).toBeVisible();
  await expect(page.getByText('2 to mark')).toBeVisible();
  await page.getByPlaceholder('For example, Tuesday training').fill('Sunday skills session');
  await page.getByRole('button', { name: 'Mark rest present' }).click();
  await expect(page.getByText('2 of 3 present', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  await expect.poll(() => backend.rpcCalls('save_attendance').length).toBe(1);
  expect(backend.rpcCalls('save_attendance')[0].p_marks).toEqual([
    { profile_id: bo.profile_id, present: true },
    { profile_id: kai.profile_id, present: false },
    { profile_id: lena.profile_id, present: true },
  ]);
});
