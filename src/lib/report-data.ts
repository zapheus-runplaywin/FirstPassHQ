import {
  fetchAll,
  type Acknowledgement,
  type ConductReportRow,
  type CourseProgress,
  type Placement,
  type PostHolder,
} from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import { namesLine } from '@/lib/people-picker';
import {
  REQUIREMENT_COLUMNS,
  type TrainingMember,
  type TrainingRequirement,
} from '@/lib/training';
import type {
  Profile,
  ScreeningNotice,
  StandDown,
  VolunteerExemption,
  WwccApplication,
} from '@/lib/types';

/** Everything the Working With Children Checks report is built from. */
export type WwccData = {
  members: Profile[];
  placements: Placement[];
  standDowns: StandDown[];
  exemptions: VolunteerExemption[];
  notices: ScreeningNotice[];
  officerName: string | null;
  acknowledgements: Acknowledgement[];
  /** Lodged check applications, open or ended in the last year. */
  applications: WwccApplication[];
  /** Who holds a safeguarding post, able to act in it or not. */
  postHolders: PostHolder[];
};

/** Everyone's place in every squad and team, in any role. */
export function loadPlacements() {
  return fetchAll<Placement>((from, to) =>
    supabase.from('team_members').select('team_id, profile_id, team_role').range(from, to),
  );
}

export async function loadWwccData(): Promise<WwccData> {
  const [
    members,
    placements,
    standDowns,
    exemptions,
    notices,
    officer,
    acknowledgements,
    applications,
    postHolders,
  ] = await Promise.all([
    // Approved members without contact details, for admins and checked
    // committee members alike, and the members who need a check for a WWC
    // Registration Officer who reads no other report (public.checks_report_members).
    fetchAll<Profile>((from, to) => supabase.rpc('checks_report_members').range(from, to)),
    fetchAll<Placement>((from, to) =>
      supabase
        .from('team_members')
        .select('team_id, profile_id, team_role')
        .in('team_role', ['coach', 'manager', 'physio'])
        .range(from, to),
    ),
    fetchAll<StandDown>((from, to) =>
      supabase
        .from('stand_downs')
        .select('*')
        .order('started_at', { ascending: false })
        .range(from, to),
    ),
    fetchAll<VolunteerExemption>((from, to) =>
      supabase.rpc('admin_volunteer_exemptions').range(from, to),
    ),
    fetchAll<ScreeningNotice>((from, to) =>
      supabase
        .from('screening_notices')
        .select('*')
        .order('received_on', { ascending: false })
        .range(from, to),
    ),
    supabase.rpc('admin_wwc_officers'),
    fetchAll<Acknowledgement>((from, to) =>
      supabase
        .from('policy_acknowledgements')
        .select('profile_id, policy_version, acknowledged_at')
        .order('acknowledged_at', { ascending: false })
        .range(from, to),
    ),
    fetchAll<WwccApplication>((from, to) =>
      supabase.rpc('admin_wwcc_applications').range(from, to),
    ),
    fetchAll<PostHolder>((from, to) =>
      supabase.rpc('safeguarding_post_members').range(from, to),
    ),
  ]);
  // Without this answer the report would say that nobody holds the post.
  if (officer.error) throw new Error(officer.error.message);
  // Every WWC Registration Officer, by name (a club can name up to 5).
  const officerNames = ((officer.data as { officer_name: string }[] | null) ?? []).map(
    (o) => o.officer_name,
  );
  const officerName = officerNames.length > 0 ? namesLine(officerNames) : null;
  return {
    members,
    placements,
    standDowns,
    exemptions,
    notices,
    officerName,
    acknowledgements,
    applications,
    postHolders,
  };
}

/**
 * The Integrity training courses for a season and who has finished each, plus
 * every season that has courses.
 */
export async function loadCourses(season: number) {
  const { data, error } = await supabase
    .from('training_requirements')
    .select(REQUIREMENT_COLUMNS)
    .eq('archived', false)
    .order('due_on')
    .order('name');
  if (error) throw new Error(error.message);
  const requirements = (data as TrainingRequirement[] | null) ?? [];
  const shown = requirements.filter((r) => r.season === season);
  const members = await Promise.all(
    shown.map((r) => supabase.rpc('training_requirement_members', { p_requirement_id: r.id })),
  );
  // A course with nobody listed would read as nobody having to do it.
  const failed = members.find((m) => m.error)?.error;
  if (failed) throw new Error(failed.message);
  const courses: CourseProgress[] = shown.map((r, i) => ({
    name: r.name,
    due_on: r.due_on,
    members: (members[i].data as TrainingMember[] | null) ?? [],
  }));
  return {
    seasons: [...new Set(requirements.map((r) => r.season))],
    courses,
  };
}

export type ConductData = {
  /** This season first, then every season someone accepted in. */
  seasons: number[];
  season: number;
  rows: ConductReportRow[];
  placements: Placement[];
};

/** The code of conduct report for a season, or for this one when none is chosen. */
export async function loadConduct(choice: number | null): Promise<ConductData> {
  const { data, error } = await supabase.rpc('admin_conduct_seasons');
  if (error) throw new Error(error.message);
  const seasons = (data as number[] | null) ?? [];
  const season = choice ?? seasons[0];
  if (season === undefined) throw new Error('Only admins read this report.');
  const [rows, placements] = await Promise.all([
    fetchAll<ConductReportRow>((from, to) =>
      supabase.rpc('admin_conduct_report', { p_season: season }).range(from, to),
    ),
    loadPlacements(),
  ]);
  return { seasons, season, rows, placements };
}
