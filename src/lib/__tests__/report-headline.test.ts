/**
 * The sentence a report opens with on screen when nothing needs action (Matt,
 * 22 and 23 December 2026, UX review item 12). It must never say all is well
 * when it isn't, or when nobody was counted.
 */
import { reportClear, type Report } from '@/lib/pdf';
import { injuriesClear } from '@/lib/reports';
import type { InjuryReportRow } from '@/lib/types';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));

const report = (extra: Partial<Report>): Report => ({ title: 'Checks', sections: [], ...extra });
const flagged = {
  title: 'Needs attention',
  columns: [{ label: 'Name' }],
  rows: [{ cells: ['Casey'], flag: true }],
};

describe('reportClear', () => {
  const clear = 'Every check is current';
  const expired = (value: number) => [{ label: 'Expired', needsAction: true, value }];

  it('says all is well only when no figure needs action and no list has a row to look at', () => {
    expect(reportClear(report({ stats: expired(0), clear }))).toBe(clear);
    expect(reportClear(report({ stats: expired(2), clear }))).toBeNull();
    expect(reportClear(report({ stats: expired(0), clear, sections: [flagged] }))).toBeNull();
  });

  it('says nothing when nobody was counted', () => {
    expect(reportClear(report({ stats: expired(0) }))).toBeNull();
  });
});

describe('injuriesClear', () => {
  const row = (extra: Partial<InjuryReportRow>) =>
    ({ status: 'cleared', acceptance: null, ...extra }) as InjuryReportRow;

  it('says every injury is cleared only when none is open or waits for the committee', () => {
    expect(injuriesClear([row({})], false)).toBe('Every injury is cleared');
    expect(injuriesClear([row({}), row({ status: 'injured' })], false)).toBeNull();
    expect(injuriesClear([row({}), row({ acceptance: 'waiting' })], false)).toBeNull();
    expect(injuriesClear([], false)).toBeNull();
  });

  it('never tells an admin who can’t see under 18s that every injury is cleared', () => {
    expect(injuriesClear([row({})], true)).toBe('Every injury you can see is cleared');
  });
});
