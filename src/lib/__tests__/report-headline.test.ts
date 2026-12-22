/**
 * The sentence a report opens with on screen (Matt, 22 December 2026, UX
 * review item 12): what needs action, or that nothing does. It must never say
 * all is well when it isn't, or when nobody was counted.
 */
import { reportHeadline, type Report } from '@/lib/pdf';
import { injuryHeadline } from '@/lib/reports';
import type { InjuryReportRow } from '@/lib/types';

jest.mock('@/lib/auth', () => ({ useAuth: jest.fn() }));
jest.mock('@/lib/club', () => ({ useClub: jest.fn() }));

const report = (extra: Partial<Report>): Report => ({ title: 'Checks', sections: [], ...extra });
const flagged = { title: 'Needs attention', columns: [{ label: 'Name' }], rows: [{ cells: ['Casey'], flag: true }] };

describe('reportHeadline', () => {
  it('names the figures that need action, and leaves out the ones at zero', () => {
    const stats = [
      { label: 'Need a check', value: 24 },
      { label: 'Expired', needs: 'expired', value: 2 },
      { label: 'Missing', needs: 'missing', value: 1 },
      { label: 'To validate', needs: 'to validate', value: 0 },
    ];
    expect(reportHeadline(report({ stats, clear: 'Every check is current' }))).toBe('2 expired, 1 missing');
  });

  it('names two at most, and says there are more', () => {
    const stats = ['a', 'b', 'c', 'd'].map((needs) => ({ label: needs, needs, value: 1 }));
    expect(reportHeadline(report({ stats }))).toBe('1 a, 1 b and more');
    expect(reportHeadline(report({ stats: stats.slice(0, 2) }))).toBe('1 a, 1 b');
  });

  it('says all is well only when no figure needs action and no list has a row to look at', () => {
    const stats = [{ label: 'Expired', needs: 'expired', value: 0 }];
    const clear = 'Every check is current';
    expect(reportHeadline(report({ stats, clear }))).toBe(clear);
    expect(reportHeadline(report({ stats, clear, sections: [flagged] }))).toBe('Something to look at');
  });

  it('says nothing when nobody was counted, and puts a report’s own sentence first', () => {
    expect(reportHeadline(report({ stats: [{ label: 'Expired', needs: 'expired', value: 0 }] }))).toBeNull();
    expect(reportHeadline(report({ headline: '87% attendance over 12 sessions', clear: 'x' }))).toBe(
      '87% attendance over 12 sessions',
    );
  });
});

describe('injuryHeadline', () => {
  const row = (extra: Partial<InjuryReportRow>) => ({ status: 'cleared', acceptance: null, ...extra }) as InjuryReportRow;

  it('counts what isn’t cleared and what waits for the committee', () => {
    const rows = [row({ status: 'injured' }), row({ acceptance: 'waiting' }), row({})];
    expect(injuryHeadline(rows, false)).toBe('1 not cleared, 1 waiting for the committee');
  });

  it('never tells an admin who can’t see under 18s that every injury is cleared', () => {
    expect(injuryHeadline([row({})], false)).toBe('Every injury is cleared');
    expect(injuryHeadline([row({})], true)).toBe('Every injury you can see is cleared');
  });
});
