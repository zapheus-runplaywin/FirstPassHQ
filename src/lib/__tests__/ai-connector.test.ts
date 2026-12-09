import { connectorAddress, dayOf, switchLine, describeUse } from '@/lib/ai-connector';

describe('the AI connector', () => {
  it('is the club project’s hq-mcp function', () => {
    expect(connectorAddress('https://abc.supabase.co')).toBe('https://abc.supabase.co/functions/v1/hq-mcp');
    expect(connectorAddress('https://abc.supabase.co/')).toBe('https://abc.supabase.co/functions/v1/hq-mcp');
  });

  it('words each use for admins', () => {
    const at = '2026-12-08T03:00:00Z';
    expect(describeUse({ at, member_name: 'Alex', tool: 'members', rows: 12 })).toBe('Alex’s assistant looked at members (12)');
    expect(describeUse({ at, member_name: 'Alex', tool: 'club_overview', rows: 1 })).toBe('Alex’s assistant looked at the club overview');
    expect(describeUse({ at, member_name: 'Alex', tool: 'approve_join_request', rows: 1 })).toBe('Alex’s assistant approved a join request');
    expect(describeUse({ at, member_name: 'Alex', tool: 'turned off', rows: 0 })).toBe('Alex turned the connector off');
    expect(describeUse({ at, member_name: 'Gale', tool: 'report_attendance', rows: 3 })).toBe('Gale’s assistant read the attendance report (3)');
    expect(describeUse({ at, member_name: 'Gale', tool: 'report_checks', rows: 2 })).toBe('Gale’s assistant read the checks report (2)');
    expect(describeUse({ at, member_name: 'Gale', tool: 'report_integrity', rows: 1 })).toBe('Gale’s assistant read the integrity training report (1)');
    expect(describeUse({ at, member_name: 'Gale', tool: 'report_medical_checks', rows: 1 })).toBe('Gale’s assistant read the medical details checks report');
    expect(describeUse({ at, member_name: 'Alex', tool: 'report_under_18s', rows: 1 })).toBe('Alex’s assistant read the under 18s report');
    expect(describeUse({ at, member_name: 'Alex', tool: 'something_new', rows: 2 })).toBe('Alex’s assistant used something_new (2)');
  });

  it('says who turned it on or off', () => {
    expect(switchLine({ on: false, changed_by_name: null, changed_at: null })).toBe('Off. No admin has turned it on yet.');
    expect(switchLine({ on: true, changed_by_name: null, changed_at: '2026-12-08T03:00:00Z' })).toMatch(/^On\. An admin turned it on on /);
  });

  it('shows a time as the club’s day', () => {
    expect(dayOf('2026-12-08T03:00:00Z')).toMatch(/^\d{2}\/\d{2}\/2026$/);
  });
});
