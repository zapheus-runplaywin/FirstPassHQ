import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { FieldRow } from '@/components/columns';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, TextField } from '@/components/ui';
import { clubToday } from '@/lib/club-time';
import { gamesProblem, yearProblem, type MilestoneDetails } from '@/lib/milestones';
import { supabase } from '@/lib/supabase';

/**
 * For admins: what HQ counts a member's milestones from, which it can't know
 * itself. The year they started with the club (HQ only knows when they joined
 * the app) and the games they played for the club before HQ.
 */
export default function MilestoneDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const thisYear = Number(clubToday().slice(0, 4));
  const [loaded, setLoaded] = useState<MilestoneDetails | null>(null);
  const [since, setSince] = useState('');
  const [games, setGames] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    supabase
      .rpc('admin_milestone_details', { p_profile_id: id })
      .maybeSingle()
      .then(({ data }) => {
        const details = (data as MilestoneDetails | null) ?? null;
        setLoaded(details);
        setSince(details?.club_since_year ? String(details.club_since_year) : '');
        setGames(String(details?.games_before_hq ?? 0));
      });
  }, [id]);

  async function save() {
    const problem = yearProblem(since, thisYear) ?? gamesProblem(games);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_set_milestone_details', {
      p_profile_id: id,
      p_club_since_year: since.trim() === '' ? null : Number(since.trim()),
      p_games_before_hq: games.trim() === '' ? 0 : Number(games.trim()),
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    router.back();
  }

  if (!loaded) return <Screen>{null}</Screen>;
  return (
    <Screen>
      <ThemedText type="small" themeColor="textSecondary">
        HQ suggests a milestone every 5 years with the club and every 50 games. It can’t know what
        happened before the club used HQ, so enter it here from the club’s own records.
      </ThemedText>
      <FieldRow>
        <TextField
          label="With the club since"
          value={since}
          onChangeText={setSince}
          placeholder="2016"
          keyboardType="number-pad"
          maxLength={4}
        />
        <TextField
          label="Games for the club before HQ"
          value={games}
          onChangeText={setGames}
          placeholder="0"
          keyboardType="number-pad"
          maxLength={4}
        />
      </FieldRow>
      <ThemedText type="small" themeColor="textSecondary">
        HQ adds the PlayHQ games of their squads and teams since you placed them in them, less days
        they were away. You check every count before it shows.
      </ThemedText>
      {loaded.milestones_off ? (
        <ThemedText type="small" themeColor="textSecondary">
          They chose to leave the milestones wall, so nothing of theirs is suggested or shown.
        </ThemedText>
      ) : null}
      <ErrorText>{error}</ErrorText>
      <Button title="Save" busy={busy} onPress={save} />
    </Screen>
  );
}
