import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { CardGrid } from '@/components/columns';
import { Screen } from '@/components/screen';
import { SelectorAnswers, useProposalAnswers } from '@/components/selector-answers';
import { StatusLine } from '@/components/status-line';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ChipGroup, ConfirmDelete, ErrorText } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { formatDateString, toDateString } from '@/lib/injuries';
import { beforeConfirming, cutWarning, stayingLine, stayingUnder, type WaitingProposal } from '@/lib/proposed-teams';
import { supabase } from '@/lib/supabase';
import type { RosterEntry, Team } from '@/lib/types';
import { TEAM_COLUMNS } from '@/lib/use-teams';

type Place = 'in' | 'out';
const PLACES: { value: Place; label: string }[] = [
  { value: 'in', label: 'Staying' },
  { value: 'out', label: 'Not staying' },
];

/**
 * An admin cuts a squad after its selection rounds (SEL-29): everyone starts
 * as staying, from what the head coach proposed or by hand, and those who
 * aren't leave together when it is confirmed. The rounds they were in keep
 * them, so their feedback can still be shared.
 */
export default function CutSquadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  // An admin who is also an athlete doesn't pick themselves (ACC-19).
  const myId = session?.user.id ?? null;
  const [squad, setSquad] = useState<Team | null>(null);
  const [athletes, setAthletes] = useState<RosterEntry[]>([]);
  const [leaving, setLeaving] = useState<Record<string, boolean>>({});
  const [proposal, setProposal] = useState<WaitingProposal | null>(null);
  const [using, setUsing] = useState(false);
  const answers = useProposalAnswers(proposal?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: squadRow }, { data: roster, error: rosterError }, { data: waiting }] = await Promise.all([
        supabase.from('teams').select(TEAM_COLUMNS).eq('id', id).single(),
        supabase.rpc('team_roster', { p_team_id: id }),
        supabase.rpc('admin_team_proposal', { p_team_id: id }),
      ]);
      const loaded = squadRow as Team | null;
      if (loaded?.kind !== 'squad' || rosterError) {
        setError(rosterError?.message ?? 'Squad not found.');
        return;
      }
      setSquad(loaded);
      // Someone here on a temporary place leaves when it ends, not in a cut.
      setAthletes(((roster as RosterEntry[] | null) ?? []).filter((m) => m.team_role === 'athlete' && !m.temporary_until));
      setProposal((waiting as WaitingProposal | null) ?? null);
    })();
  }, [id]);

  if (!squad) {
    return (
      <Screen>
        <ErrorText>{error}</ErrorText>
      </Screen>
    );
  }

  const out = athletes.filter((a) => leaving[a.profile_id]);
  // Said again at the last step, and it never stops them (SEL-35).
  const warnFirst = proposal && using && answers ? beforeConfirming(answers) : null;

  function fillProposed() {
    if (!proposal) return;
    const staying = stayingUnder(proposal);
    setLeaving(Object.fromEntries(athletes.map((a) => [a.profile_id, a.profile_id !== myId && !staying.has(a.profile_id)])));
    setUsing(true);
  }

  async function sendBack() {
    if (!proposal) return;
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('admin_send_back_team_proposal', { p_proposal_id: proposal.id });
    setBusy(false);
    setError(rpcError?.message ?? null);
    if (rpcError) return;
    setProposal(null);
    setUsing(false);
  }

  async function cut() {
    setBusy(true);
    const { error: rpcError } = await supabase.rpc('admin_cut_squad', {
      p_squad_id: id,
      p_leaving: out.map((a) => a.profile_id),
      p_proposal_id: proposal && using ? proposal.id : null,
    });
    setBusy(false);
    setError(rpcError?.message ?? null);
    if (!rpcError) router.back();
  }

  return (
    <Screen wide>
      <Stack.Screen options={{ title: squad.name }} />
      {proposal ? (
        <Card>
          <ThemedText type="cardTitle">{`${proposal.sent_by_name ?? 'The head coach'} proposed who stays`}</ThemedText>
          <ThemedText type="small">
            {`${proposal.places.length} staying, from ${proposal.round_name}, sent ${formatDateString(toDateString(new Date(proposal.sent_at)))}`}
          </ThemedText>
          {proposal.left_to_you.length > 0 ? (
            <ThemedText type="small">
              {`They can’t choose for themselves or their own child, so ${proposal.left_to_you.map((a) => a.name ?? 'one athlete').join(' and ')} is left to you.`}
            </ThemedText>
          ) : null}
          <SelectorAnswers answers={answers} confirming />
          {using ? (
            <StatusLine text="Who they proposed is below. Check it, then confirm." tone="attention" />
          ) : (
            <Button title="Use what they proposed" variant="secondary" onPress={fillProposed} />
          )}
          <ConfirmDelete
            title="Send back"
            warning="The head coach is asked to talk to you and send it again. Nobody leaves the squad."
            confirmTitle="Send back"
            onConfirm={sendBack}
            busy={busy}
          />
        </Card>
      ) : null}
      <Card>
        <ThemedText type="cardTitle">{stayingLine(athletes.length - out.length, out.length)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Everyone starts as staying. Choose who isn’t: they leave the squad and its teams, and stay members of the
          club. The selection rounds they were in keep them, so the head coach can still share how they went.
        </ThemedText>
      </Card>
      {athletes.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          There are no athletes in this squad.
        </ThemedText>
      ) : (
        <CardGrid>
          {athletes.map((a) => (
            <Card key={a.profile_id}>
              {a.profile_id === myId ? (
                <>
                  <ThemedText type="smallBold">{a.full_name ?? 'Unnamed member'}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    This is you. Another admin chooses.
                  </ThemedText>
                </>
              ) : (
                <ChipGroup
                  label={a.full_name ?? 'Unnamed member'}
                  options={PLACES}
                  selected={[leaving[a.profile_id] ? 'out' : 'in']}
                  onToggle={(place) => setLeaving((now) => ({ ...now, [a.profile_id]: place === 'out' }))}
                />
              )}
            </Card>
          ))}
        </CardGrid>
      )}
      <ErrorText>{error}</ErrorText>
      {out.length > 0 || (proposal && using) ? (
        <ConfirmDelete
          main
          title={out.length > 0 ? `Cut ${out.length} from the squad` : 'Confirm everyone stays'}
          warning={[warnFirst, cutWarning(out.map((a) => a.full_name ?? 'Unnamed member'))].filter(Boolean).join(' ')}
          confirmTitle="Confirm the squad"
          onConfirm={cut}
          busy={busy}
        />
      ) : null}
    </Screen>
  );
}
