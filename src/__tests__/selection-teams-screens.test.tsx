/**
 * What everyone signed (SEL-26) and the team a head coach proposes to an
 * admin (SEL-27), and the rows on a round that open them. Who may read or
 * send either is the database's call
 * (supabase/tests/selection-proposed-teams.sql); the admin's side is in
 * admin-groups-screens.test.tsx.
 */
import { fireEvent, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import AgreeScreen from '@/app/assessments/agree';
import ProposeTeamScreen from '@/app/assessments/propose';
import RoundScreen from '@/app/assessments/round';
import SignedScreen from '@/app/assessments/signed';
import { makeCriteria } from '@/lib/assessments';

import { clearCalls, onlyRpcCall, rpcCalls } from './helpers/calls';
import { openScreen, resetClub, setClubFeatures, settle, type BackendOptions } from './helpers/harness';

jest.mock('@/lib/club', () => jest.requireActual('./helpers/harness').clubModuleMock());
jest.mock('@/lib/club-choice', () => jest.requireActual('./helpers/harness').clubChoiceModuleMock());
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
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-file-system', () => {
  class MockFile {
    static written: { uri: string; bytes: Uint8Array }[] = [];
    uri: string;
    constructor(dir: string, name: string) {
      this.uri = `${dir}/${name}`;
    }
    write(bytes: Uint8Array) {
      MockFile.written.push({ uri: this.uri, bytes });
    }
  }
  return { File: MockFile, Paths: { cache: 'file:///cache' } };
});


jest.setTimeout(20000);

beforeEach(() => {
  resetClub();
  setClubFeatures({ selectionAssessments: true });
  clearCalls();
});

const placeholder = (route: string) =>
  function Shown() {
    return <Text>{`screen:${route}`}</Text>;
  };

const press = async (text: string | RegExp, index = 0) => {
  await fireEvent.press(screen.getAllByText(text)[index]);
  await settle(6);
};


const SHEET = {
  id: 'r1', name: 'Trials', team_name: '17 & Under squad', starts_on: '2026-10-01', ends_on: '2026-11-30', phase: 1, round_number: 2,
  criteria_set_name: null, description: null, closed: false, today: '2026-10-14', hidden: 0,
  criteria: makeCriteria([{ name: 'Technical ability', items: ['Passing'] }]),
  athletes: ['Ava', 'Ella', 'Mia'].map((name) => ({
    id: name.toLowerCase(), name, is_minor: true, observations: 1, my_observations: 1, assessors: 1, groups_covered: 1, last_observed_on: '2026-10-10',
  })),
};
const SIGNED = [
  { athlete_id: 'ava', name: 'Ava', signed: [
    { name: 'Casey Coach', mine: true, recommendation: 'Final team' },
    { name: 'Ola Selector', mine: false, recommendation: 'Final team' },
  ] },
  { athlete_id: 'mia', name: 'Mia', signed: [{ name: 'Casey Coach', mine: true, recommendation: null }] },
];
const team = (team_id: string, team_name: string, proposal: unknown = null) => ({ team_id, team_name, proposal });
const sent = (status: string, extra: object = {}) => ({
  id: 'tp1', status, sent_by_name: 'Casey Coach', sent_at: '2026-10-12T04:00:00Z', answered_by_name: null, answered_at: null,
  places: [{ athlete_id: 'ava', selection: 'touring' }], ...extra,
});

async function open(path: string, rpcs: BackendOptions['rpcs'] = {}, options: BackendOptions = {}) {
  await openScreen(
    'coach',
    {
      'assessments/round': RoundScreen, 'assessments/signed': SignedScreen, 'assessments/propose': ProposeTeamScreen, 'assessments/agree': AgreeScreen,
      'assessments/summary': placeholder('assessments/summary'), 'assessments/release': placeholder('assessments/release'),
    },
    path,
    {},
    {
      rpcs: {
        selection_round_sheet: SHEET, selection_round_signed: SIGNED, selection_round_dates: [], selection_round_feedback: [],
        selection_round_releases: [], selection_round_summaries: [], i_lead_selection_round: true,
        selection_round_proposals: [team('t1', '17 & Under Blue')], propose_team: 'tp2', take_back_team_proposal: null, ...rpcs,
      },
      ...options,
    },
  );
}
const calls = rpcCalls;
/** The place chip of one athlete: athletes are listed in the sheet's order. */
const place = (label: 'Final team' | 'Training partner', athlete: number) => press(label, athlete);

beforeEach(() => {
  resetClub();
  setClubFeatures({ selectionAssessments: true });
  clearCalls();
});

describe('the rows on a round', () => {
  it('opens what everyone signed once the selector has signed, and proposing for the head coach', async () => {
    await open('/assessments/round?id=r1', { selection_round_summaries: [{ athlete_id: 'ava', mine: 'signed', signed: 2 }] });
    expect(screen.getByText('What everyone signed')).toBeTruthy();
    await press('Propose a squad or team');
    expect(calls('selection_round_proposals')).toEqual([{ p_round_id: 'r1' }]);
  });

  it('has neither for a selector who hasn’t signed and doesn’t lead', async () => {
    await open('/assessments/round?id=r1', { i_lead_selection_round: false });
    expect(screen.getByText('Ava')).toBeTruthy();
    expect(screen.queryByText('What everyone signed')).toBeNull();
    expect(screen.queryByText('Propose a squad or team')).toBeNull();
  });

  it('keeps an athlete who has left the squad, said beside their name, without asking for more about them (SEL-28)', async () => {
    const athletes = SHEET.athletes.map((a) => ({ ...a, left: a.id === 'mia', observations: a.id === 'mia' ? 0 : 1 }));
    await open('/assessments/round?id=r1', { selection_round_sheet: { ...SHEET, athletes } });
    expect(screen.getAllByText('Not in the squad now')).toHaveLength(1);
    expect(screen.queryByText(/^Nothing written \(/)).toBeNull();
  });

  it('proposes nothing from a closed round', async () => {
    await open('/assessments/round?id=r1', { selection_round_sheet: { ...SHEET, closed: true } });
    expect(screen.queryByText('Propose a squad or team')).toBeNull();
  });
});

describe('what everyone signed', () => {
  it('names each selector and what they recommended, and opens the summaries', async () => {
    await open('/assessments/signed?round=r1');
    expect(screen.getByText('Casey Coach (you): Final team')).toBeTruthy();
    expect(screen.getByText('Ola Selector: Final team')).toBeTruthy();
    expect(screen.getByText('Casey Coach (you): no recommendation')).toBeTruthy();
    expect(screen.getByText('No other selector has signed yet')).toBeTruthy();
    // An athlete the selector hasn't signed for isn't in the list at all.
    expect(screen.queryByText('Ella')).toBeNull();
    await press('Ava');
    expect(screen.getByText('screen:assessments/summary')).toBeTruthy();
  });

  it('says so when nothing is signed yet, and shows why it can’t load', async () => {
    await open('/assessments/signed?round=r1', { selection_round_signed: [] });
    expect(screen.getByText('You haven’t signed a summary in this round yet.')).toBeTruthy();
    await open('/assessments/signed?round=r1', {}, { rpcErrors: { selection_round_signed: 'You are not one of this round’s selectors' } });
    expect(screen.getByText('You are not one of this round’s selectors')).toBeTruthy();
  });
});

describe('proposing a team', () => {
  it('sends names and places after asking once, with nothing sent before', async () => {
    await open('/assessments/propose?round=r1');
    expect(screen.getByText('Casey Coach (you): Final team\nOla Selector: Final team')).toBeTruthy();
    expect(screen.getByText('You haven’t signed a summary yet')).toBeTruthy();
    expect(screen.getByText('Pick at least one athlete to send.')).toBeTruthy();
    await place('Final team', 0);
    await place('Training partner', 1);
    await place('Final team', 2);
    // Tapping a place again takes it off.
    await place('Final team', 2);
    expect(screen.getByText('1 final team · 1 training partner')).toBeTruthy();
    await press('Send to an admin');
    expect(screen.getByText(/^1 final team · 1 training partner\. The other selectors are asked whether they agree, once they’ve signed for everyone\. Talk to each athlete before the admin confirms/)).toBeTruthy();
    expect(calls('propose_team')).toEqual([]);
    await press('Send now');
    expect(calls('propose_team')).toEqual([{
      p_round_id: 'r1', p_team_id: 't1',
      p_places: [{ athlete_id: 'ava', selection: 'touring' }, { athlete_id: 'ella', selection: 'training_partner' }],
      p_reasons: [],
    }]);
  });

  it('keeps the places when it can’t be sent, with the reason', async () => {
    await open('/assessments/propose?round=r1', {}, { rpcErrors: { propose_team: 'This round is closed.' } });
    await place('Final team', 0);
    await press('Send to an admin');
    await press('Send now');
    expect(screen.getByText('This round is closed.')).toBeTruthy();
    expect(screen.getByText('1 final team · 0 training partners')).toBeTruthy();
  });

  it('can’t be changed while an admin has it, until it is taken back', async () => {
    await open('/assessments/propose?round=r1', { selection_round_proposals: [team('t1', '17 & Under Blue', sent('sent'))] });
    expect(screen.getByText(/^Sent .*12.*2026, waiting for an admin$/)).toBeTruthy();
    expect(screen.getByText('Ava')).toBeTruthy();
    expect(screen.queryByText('Ella')).toBeNull();
    expect(screen.queryByText('Training partner')).toBeNull();
    // The head coach reads who agrees, by name (SEL-33).
    expect(calls('team_proposal_answers_for')).toEqual([{ p_proposal_id: 'tp1' }]);
    await press('Take back to change');
    await press('Take back');
    expect(calls('take_back_team_proposal')).toEqual([{ p_proposal_id: 'tp1' }]);
  });

  it('starts from what was sent when an admin sends it back, and says who confirmed one', async () => {
    const answered = { answered_by_name: 'Dana Admin', answered_at: '2026-10-13T04:00:00Z' };
    await open('/assessments/propose?round=r1&team=t2', {
      selection_round_proposals: [team('t1', '17 & Under Blue', sent('confirmed', answered)), team('t2', '17 & Under Gold', sent('sent_back', answered))],
    });
    expect(screen.getByText(/^Dana Admin sent it back .*13.*2026\. Talk to them, then send it again\.$/)).toBeTruthy();
    expect(screen.getByText('1 final team · 0 training partners')).toBeTruthy();
    await press('17 & Under Blue');
    expect(screen.getByText(/^Dana Admin confirmed it .*13.*2026$/)).toBeTruthy();
  });

  it('asks which team when there are several, and leaves the head coach’s own child to the admin', async () => {
    await open('/assessments/propose?round=r1', {
      selection_round_sheet: { ...SHEET, hidden: 1 },
      selection_round_proposals: [team('t1', '17 & Under Blue'), team('t2', '17 & Under Gold')],
    });
    expect(screen.queryByText('Ava')).toBeNull();
    await press('17 & Under Gold');
    expect(screen.getByText('Ava')).toBeTruthy();
    expect(screen.getByText(/The admin decides their place\.$/)).toBeTruthy();
  });

  it('proposes who stays in the squad itself, with one place and nobody who has left (SEL-29)', async () => {
    const athletes = SHEET.athletes.map((a) => ({ ...a, left: a.id === 'mia' }));
    await open('/assessments/propose?round=r1', {
      selection_round_sheet: { ...SHEET, athletes },
      selection_round_proposals: [{ ...team('s1', '17 & Under squad'), kind: 'squad' }, { ...team('t1', '17 & Under Blue'), kind: 'team' }],
    });
    await press('17 & Under squad');
    expect(screen.queryByText('Mia')).toBeNull();
    expect(screen.queryByText('Training partner')).toBeNull();
    await press('Stays in the squad', 0);
    expect(screen.getByText('1 staying · 1 not staying')).toBeTruthy();
    await press('Send to an admin');
    expect(screen.getByText(/those who aren’t staying leave the squad at once\.$/)).toBeTruthy();
    await press('Send now');
    expect(calls('propose_team')).toEqual([{ p_round_id: 'r1', p_team_id: 's1', p_places: [{ athlete_id: 'ava', selection: 'touring' }], p_reasons: [] }]);
  });

  describe('where no other selector agrees (SEL-36)', () => {
    const view = (id: string, mine: string, ...others: string[]) => ({
      athlete_id: id, name: id, signed: [{ name: 'Casey Coach', mine: true, recommendation: mine }, ...others.map((recommendation, i) => ({ name: `Selector ${i}`, mine: false, recommendation }))],
    });
    const signed = [view('ava', 'Final team', 'Training partner', 'Not selected this time'), view('ella', 'Not selected this time', 'Final team')];

    it('asks why before it can be sent, for someone placed and someone left out', async () => {
      await open('/assessments/propose?round=r1', { selection_round_signed: signed });
      await place('Final team', 0);
      expect(screen.getByText('No other selector recommended this')).toBeTruthy();
      expect(screen.getByText('No other selector recommended leaving them out')).toBeTruthy();
      expect(screen.getByText(/^Say why for 2 athletes before you send: .* The round’s auditors read your reasons\. Admins, the other selectors, athletes and parents don’t\.$/)).toBeTruthy();
      expect(screen.queryByText('Send to an admin')).toBeNull();
      await fireEvent.changeText(screen.getByLabelText('Why, for Ava'), ' We need a defender ');
      expect(screen.getByText(/^Say why for one athlete before you send/)).toBeTruthy();
      await fireEvent.changeText(screen.getByLabelText('Why, for Ella'), 'Injured');
      await press('Send to an admin');
      await press('Send now');
      expect(onlyRpcCall('propose_team')).toEqual({
        p_round_id: 'r1', p_team_id: 't1', p_places: [{ athlete_id: 'ava', selection: 'touring' }],
        p_reasons: [{ athlete_id: 'ava', reason: 'We need a defender' }, { athlete_id: 'ella', reason: 'Injured' }],
      });
    });

    it('shows the head coach the reasons they sent, for someone left out too', async () => {
      await open('/assessments/propose?round=r1', {
        selection_round_signed: signed,
        selection_round_proposals: [team('t1', '17 & Under Blue', sent('sent', { reasons: [{ athlete_id: 'ella', reason: 'Injured' }] }))],
      });
      expect(screen.getByText('Left out')).toBeTruthy();
      expect(screen.getByText('Your reason, for the auditor: Injured')).toBeTruthy();
      expect(screen.queryByLabelText('Why, for Ella')).toBeNull();
    });
  });

  it('says when the squad has no teams, and shows why it can’t load', async () => {
    await open('/assessments/propose?round=r1', { selection_round_proposals: [] });
    expect(screen.getByText(/has no teams yet\. Ask an admin to add one\.$/)).toBeTruthy();
    await open('/assessments/propose?round=r1', {}, { rpcErrors: { selection_round_proposals: 'Only the head coach can propose a team' } });
    expect(screen.getByText('Only the head coach can propose a team')).toBeTruthy();
  });
});

describe('a selector saying whether they agree (SEL-33)', () => {
  const athlete = (id: string, name: string, place: string | null, left_to_admin = false) => ({ id, name, place, left_to_admin });
  const proposal = (extra: object = {}) => ({
    id: 'tp1', team_id: 't1', team_name: '17 & Under Blue', kind: 'team', status: 'sent', sent_by_name: 'Casey Coach', sent_by_me: false,
    sent_at: '2026-10-12T04:00:00Z', answered_at: null, changed: false, my_answer: null,
    athletes: [athlete('ava', 'Ava', 'touring'), athlete('ella', 'Ella', null), athlete('remy', 'Remy', null, true)], ...extra,
  });
  const openAgree = (proposals: unknown[], extra: object = {}, options: BackendOptions = {}) =>
    open('/assessments/agree?round=r1&team=t1', { selector_round_proposals: { left_to_sign: 0, hidden: 0, proposals, ...extra }, answer_team_proposal: null, i_lead_selection_round: false }, options);

  it('is offered on the round to a selector who has signed and isn’t its head coach', async () => {
    const signed = { selection_round_summaries: [{ athlete_id: 'ava', mine: 'signed', signed: 2 }] };
    await open('/assessments/round?id=r1', { ...signed, i_lead_selection_round: false, selector_round_proposals: { left_to_sign: 0, hidden: 0, proposals: [] } });
    await press('Proposed squad or team');
    expect(screen.getByText(/hasn’t proposed a squad or team from this round yet/)).toBeTruthy();
    await open('/assessments/round?id=r1', signed);
    expect(screen.queryByText('Proposed squad or team')).toBeNull();
  });

  it('asks for their own summaries first, showing nobody’s place', async () => {
    await openAgree([proposal({ athletes: [] })], { left_to_sign: 2 });
    expect(screen.getByText(/^You have 2 summaries left to sign/)).toBeTruthy();
    expect(screen.queryByText('Do you agree?')).toBeNull();
  });

  it('shows each place beside what was signed, who an admin decides, and that their own child is left out', async () => {
    await openAgree([proposal()], { hidden: 1 });
    expect(screen.getByText('Final team')).toBeTruthy();
    expect(screen.getByText('Casey Coach (you): Final team\nOla Selector: Final team')).toBeTruthy();
    expect(screen.getByText('Not in this team (1)')).toBeTruthy();
    expect(screen.getByText(/^An admin decides Remy,/)).toBeTruthy();
    expect(screen.getByText(/^1 athlete isn’t shown because you are their parent or/)).toBeTruthy();
  });

  it('agrees after asking once, saying who sees it', async () => {
    await openAgree([proposal()]);
    await press('Agree');
    expect(screen.getByText(/Admins and the\s+committee only see how many agree/)).toBeTruthy();
    await press('Send your answer');
    expect(calls('answer_team_proposal')).toEqual([]);
    await press('Send now');
    expect(calls('answer_team_proposal')).toEqual([{ p_proposal_id: 'tp1', p_agrees: true, p_reason: null }]);
  });

  it('needs a reason not to agree, and keeps it when it can’t be sent', async () => {
    await openAgree([proposal()], {}, { rpcErrors: { answer_team_proposal: 'This was changed or already answered. Open it again.' } });
    await press('Don’t agree');
    expect(screen.queryByText('Send your answer')).toBeNull();
    await fireEvent.changeText(screen.getByPlaceholderText(/showed different things/), ' Too close to call ');
    await press('Send your answer');
    await press('Send now');
    expect(calls('answer_team_proposal')).toEqual([{ p_proposal_id: 'tp1', p_agrees: false, p_reason: 'Too close to call' }]);
    expect(screen.getByText('This was changed or already answered. Open it again.')).toBeTruthy();
    expect(screen.getByDisplayValue(' Too close to call ')).toBeTruthy();
  });

  it('shows their answer, which they can change until it is confirmed', async () => {
    const my_answer = { agrees: false, reason: 'Too close', answered_at: '2026-10-13T04:00:00Z' };
    await openAgree([proposal({ my_answer })]);
    expect(screen.getByText(/^You said you don’t agree, /)).toBeTruthy();
    expect(screen.queryByText('Do you agree?')).toBeNull();
    await press('Change your answer');
    expect(screen.getByText('Do you agree?')).toBeTruthy();
    await openAgree([proposal({ my_answer, status: 'confirmed', answered_at: '2026-10-14T04:00:00Z', changed: true })]);
    expect(screen.getByText(/^An admin confirmed it .*, with changes$/)).toBeTruthy();
    expect(screen.queryByText('Change your answer')).toBeNull();
  });

  it('asks a head coach nothing about what they proposed, and shows each squad or team', async () => {
    await openAgree([proposal({ sent_by_me: true }), proposal({ id: 'tp2', team_id: 's1', team_name: 'Squad', kind: 'squad' })]);
    expect(screen.queryByText('Do you agree?')).toBeNull();
    await press('Squad');
    expect(screen.getByText('Stays in the squad')).toBeTruthy();
    expect(screen.getByText('Not staying (1)')).toBeTruthy();
    expect(screen.getByText('Do you agree?')).toBeTruthy();
  });
});
