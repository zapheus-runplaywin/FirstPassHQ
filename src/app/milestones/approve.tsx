import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { MilestoneRow } from '@/components/milestones';
import { PersonPicker } from '@/components/person-picker';
import { Screen } from '@/components/screen';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { PROFILE_COLUMNS } from '@/lib/auth';
import { clubToday } from '@/lib/club-time';
import {
  TITLE_MAX,
  dayProblem,
  suggestionKey,
  titleProblem,
  useMilestoneSuggestions,
  type AdminMilestone,
  type MilestoneSuggestion,
} from '@/lib/milestones';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

type Tab = 'suggested' | 'add' | 'wall';

/**
 * For admins: the milestones HQ suggests, each with how it was counted, to
 * approve (in the admin's own words if they like) or leave with "Not now",
 * which means it isn't suggested again; a milestone added by hand; and what
 * is on the wall, to take down. Nothing shows until an admin approves it.
 */
export default function ApproveMilestonesScreen() {
  const { suggestions, reloadSuggestions } = useMilestoneSuggestions();
  const [tab, setTab] = useState<Tab>('suggested');
  const [onWall, setOnWall] = useState<AdminMilestone[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadWall = useCallback(async () => {
    const { data, error: rpcError } = await supabase.rpc('admin_milestones');
    if (rpcError) setError(rpcError.message);
    setOnWall((data as AdminMilestone[] | null) ?? []);
  }, []);
  useFocusEffect(
    useCallback(() => {
      loadWall();
    }, [loadWall]),
  );

  async function reload() {
    await Promise.all([reloadSuggestions(), loadWall()]);
  }

  return (
    <Screen>
      <ChipGroup
        oneLine
        options={[
          {
            value: 'suggested',
            label: suggestions.length > 0 ? `To approve (${suggestions.length})` : 'To approve',
          },
          { value: 'add', label: 'Add one' },
          { value: 'wall', label: 'On the wall' },
        ]}
        selected={[tab]}
        onToggle={setTab}
      />
      <ErrorText>{error}</ErrorText>
      {tab === 'suggested' ? (
        <Suggestions suggestions={suggestions} onChanged={reload} />
      ) : tab === 'add' ? (
        <AddMilestone
          onAdded={async () => {
            await reload();
            setTab('wall');
          }}
        />
      ) : (
        <OnTheWall milestones={onWall} onChanged={reload} />
      )}
    </Screen>
  );
}

function Suggestions({
  suggestions,
  onChanged,
}: {
  suggestions: MilestoneSuggestion[];
  onChanged: () => Promise<void>;
}) {
  if (suggestions.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
        Nothing to approve. HQ suggests 50 games and every 50 after, every 5 years with the club,
        and debuts. Enter a member’s games before HQ and the year they started on their page.
      </ThemedText>
    );
  }
  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        HQ doesn’t know who took the court in each game, so check each count before you approve it.
        Not now means it isn’t suggested again.
      </ThemedText>
      {suggestions.map((s) => (
        <Suggestion key={suggestionKey(s)} suggestion={s} onChanged={onChanged} />
      ))}
    </>
  );
}

function Suggestion({
  suggestion,
  onChanged,
}: {
  suggestion: MilestoneSuggestion;
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(suggestion.title);
  const [busy, setBusy] = useState<'show' | 'skip' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(show: boolean) {
    const problem = show ? titleProblem(title) : null;
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(show ? 'show' : 'skip');
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_save_milestone', {
      p_profile_id: suggestion.profile_id,
      p_kind: suggestion.kind,
      p_value: suggestion.value,
      p_team_id: suggestion.team_id,
      p_team_name: suggestion.team_name,
      p_title: show ? title.trim() : suggestion.title,
      p_achieved_on: suggestion.achieved_on,
      p_show: show,
    });
    setBusy(null);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await onChanged();
  }

  return (
    <Card>
      <MilestoneRow milestone={{ ...suggestion, title }} detail={suggestion.how} />
      {suggestion.is_child ? (
        <ThemedText type="small" themeColor="textSecondary">
          {suggestion.consent
            ? `Under 18: shows as “${suggestion.member_name.split(' ')[0]}” to their own squads and teams and their parents only.`
            : 'Under 18: no parent has said yes yet. Approved, it waits and shows only once they do, to their own squads and teams.'}
        </ThemedText>
      ) : null}
      {editing ? (
        <TextField
          label="What the wall says"
          value={title}
          onChangeText={setTitle}
          maxLength={TITLE_MAX}
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
      <View style={styles.buttons}>
        <View style={styles.grow}>
          <Button title="Not now" variant="secondary" busy={busy === 'skip'} onPress={() => decide(false)} />
        </View>
        {!editing ? (
          <View style={styles.grow}>
            <Button title="Edit" variant="secondary" onPress={() => setEditing(true)} />
          </View>
        ) : null}
        <View style={styles.grow}>
          <Button title="Approve" busy={busy === 'show'} onPress={() => decide(true)} />
        </View>
      </View>
    </Card>
  );
}

function AddMilestone({ onAdded }: { onAdded: () => Promise<void> }) {
  const today = clubToday();
  const [people, setPeople] = useState<Profile[]>([]);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [day, setDay] = useState<string | null>(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('status', 'approved')
      .neq('role', 'volunteer')
      .order('full_name')
      .then(({ data }) => setPeople((data as Profile[] | null) ?? []));
  }, []);

  async function save() {
    const problem =
      (memberId ? null : 'Choose who it’s for.') ?? titleProblem(title) ?? dayProblem(day ?? '', today);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc('admin_save_milestone', {
      p_profile_id: memberId,
      p_kind: 'custom',
      p_value: null,
      p_team_id: null,
      p_team_name: null,
      p_title: title.trim(),
      p_achieved_on: day,
      p_show: true,
    });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    setMemberId(null);
    setTitle('');
    await onAdded();
  }

  return (
    <>
      <ThemedText type="small" themeColor="textSecondary">
        Anything the club wants to celebrate: a captaincy, an award the club has announced, a state
        selection or life membership. A child’s shows only to their own squads and teams, with their
        first name, once a parent has said yes.
      </ThemedText>
      <PersonPicker label="Who it’s for" people={people} selected={memberId} onChange={setMemberId} />
      <TextField
        label="What the wall says"
        value={title}
        onChangeText={setTitle}
        placeholder="Named club captain for 2027"
        maxLength={TITLE_MAX}
      />
      <DateField
        label="When"
        value={day}
        onChange={setDay}
        max={today}
        quickPicks={[
          { label: 'Today', days: 0 },
          { label: 'Yesterday', days: -1 },
        ]}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Add to the wall" busy={busy} onPress={save} />
    </>
  );
}

function OnTheWall({
  milestones,
  onChanged,
}: {
  milestones: AdminMilestone[];
  onChanged: () => Promise<void>;
}) {
  if (milestones.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary" style={styles.empty}>
        Nothing on the wall yet.
      </ThemedText>
    );
  }
  return (
    <>
      {milestones.map((m) => (
        <WallItem key={m.id} milestone={m} onChanged={onChanged} />
      ))}
    </>
  );
}

function WallItem({ milestone, onChanged }: { milestone: AdminMilestone; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function takeDown() {
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('admin_remove_milestone', { p_id: milestone.id });
    setBusy(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    await onChanged();
  }

  return (
    <Card>
      <MilestoneRow milestone={milestone} />
      {!milestone.showing ? (
        <StatusLine
          tone="quiet"
          text={
            milestone.is_child
              ? 'Not showing: no parent has said yes'
              : 'Not showing: they left the milestones wall'
          }
        />
      ) : null}
      <ErrorText>{error}</ErrorText>
      <ConfirmDelete
        title="Take down"
        warning="It goes from the wall for everyone and isn’t suggested again."
        confirmTitle="Take it down"
        busy={busy}
        onConfirm={takeDown}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  grow: { flex: 1 },
});
