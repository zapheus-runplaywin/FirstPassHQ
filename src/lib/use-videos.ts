import { useAuth } from '@/lib/auth';
import { useClub } from '@/lib/club';
import { useCaptainedGroupIds } from '@/lib/messages';
import { rolesOf } from '@/lib/roles';
import { videosFor, type VideoGroup, type VideoTitle } from '@/lib/videos';

/**
 * The titles a member holds that videos can be for: captain or vice captain
 * of a team they play in, or club captain; the safeguarding posts they hold
 * or act in; Head Physio.
 */
export function useVideoTitles(): VideoTitle[] {
  const { profile, isClubCaptain, safeguardingPosts } = useAuth();
  const captained = useCaptainedGroupIds();
  const titles: VideoTitle[] = [...safeguardingPosts];
  if (captained.size > 0 || isClubCaptain) titles.push('captain');
  if (profile?.head_physio) titles.push('head_physio');
  return titles;
}

/**
 * The video tutorials this member is offered, grouped by who they're for:
 * every one for admins; for anyone else, the groups for their roles and
 * titles. Either way, only videos about features the club has on (DOC-10).
 */
export function useVideoGroups(): { groups: VideoGroup[] } {
  const { profile, isAdmin } = useAuth();
  const { features } = useClub();
  const titles = useVideoTitles();
  const groups = profile
    ? videosFor(rolesOf(profile), { admin: isAdmin, features, titles })
    : [];
  return { groups };
}
