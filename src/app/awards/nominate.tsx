import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nominateLabel, nominationsCloseLabel } from '@/lib/awards';
import { isMinor } from '@/lib/age';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { AwardNominationChoice, AwardNominationSlot } from '@/lib/types';

/**
 * Nominating for an award: tap up to the number allowed. Adults can say why
 * in a line; members under 18 pick names only. Only admins read the reasons,
 * and nobody sees who nominated whom.
 */
export default function NominateScreen() {
  const theme = useTheme();
  const { profile } = useAuth();
  const params = useLocalSearchParams<{ award: string; team?: string }>();
  const teamId = params.team || null;
  const minor = profile ? isMinor(profile.date_of_birth, profile.under_17) : true;

  const [slot, setSlot] = useState<AwardNominationSlot | null | undefined>(undefined);
  const [choices, setChoices] = useState<AwardNominationChoice[] | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    (async () => {
      const [slots, list] = await Promise.all([
        supabase.rpc('award_nomination_slots'),
        supabase.rpc('award_nomination_choices', { p_award_id: params.award, p_team_id: teamId }),
      ]);
      if (!current) return;
      const found = ((slots.data as AwardNominationSlot[] | null) ?? []).find(
        (s) => s.award_id === params.award && s.team_id === teamId,
      );
      const rows = (list.data as AwardNominationChoice[] | null) ?? [];
      setSlot(found ?? null);
      setChoices(rows);
      setPicks(rows.filter((c) => c.nominated).map((c) => c.id));
      setReasons(Object.fromEntries(rows.filter((c) => c.reason).map((c) => [c.id, c.reason ?? ''])));
    })();
    return () => {
      current = false;
    };
  }, [params.award, teamId]);

  if (slot === undefined || choices === null) return <Screen>{null}</Screen>;

  if (slot === null) {
    return (
      <Screen>
        <ThemedText type="small" themeColor="textSecondary">
          Nominations have closed, or aren’t open to you.
        </ThemedText>
      </Screen>
    );
  }

  const each = slot.nominations_each;

  function toggle(id: string) {
    setError(null);
    setPicks((current) =>
      current.includes(id)
        ? current.filter((p) => p !== id)
        : each === 1
          ? [id]
          : current.length < each
            ? [...current, id]
            : current,
    );
  }

  async function save() {
    setSaving(true);
    setError(null);
    const { error: saveError } = await supabase.rpc('save_award_nominations', {
      p_award_id: params.award,
      p_team_id: teamId,
      p_picks: picks,
      p_reasons: minor ? null : picks.map((id) => (reasons[id] ?? '').trim()),
    });
    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    router.back();
  }

  const picked = choices.filter((c) => picks.includes(c.id));

  return (
    <Screen>
      <Stack.Screen options={{ title: `Nominate: ${slot.award_name}` }} />
      <Card>
        <ThemedText type="cardTitle">{slot.award_name}</ThemedText>
        {slot.team_name ? <ThemedText type="small">{slot.team_name}</ThemedText> : null}
        {slot.description ? (
          <ThemedText type="small" themeColor="textSecondary">
            {slot.description}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">
          {nominateLabel(each)} · {nominationsCloseLabel(slot.closes_at)}
        </ThemedText>
      </Card>

      <ThemedText type="small" themeColor="textSecondary">
        Everyone nominated goes on the ballot when voting opens. Nominations are secret: only
        admins see them, and nobody sees who nominated whom.
      </ThemedText>

      {choices.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          There’s nobody to nominate yet.
        </ThemedText>
      ) : (
        <>
          <View style={styles.list}>
            {choices.map((c) => {
              const on = picks.includes(c.id);
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={on ? `${c.name}, nominated` : c.name}
                  onPress={() => toggle(c.id)}
                  style={({ pressed }) => [
                    styles.nominee,
                    {
                      backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
                      borderColor: on ? theme.accent : 'transparent',
                    },
                  ]}>
                  <ThemedText style={styles.flex}>{c.name}</ThemedText>
                  {on ? <ThemedText type="smallBold">✓</ThemedText> : null}
                </Pressable>
              );
            })}
          </View>

          {!minor
            ? picked.map((c) => (
                <TextField
                  key={c.id}
                  label={`Why ${c.name}? (optional)`}
                  value={reasons[c.id] ?? ''}
                  onChangeText={(text) => setReasons((r) => ({ ...r, [c.id]: text }))}
                  placeholder="A line for the admins"
                  multiline
                  maxLength={300}
                />
              ))
            : null}

          <ErrorText>{error}</ErrorText>
          <Button
            title={slot.nominated > 0 ? 'Change my nomination' : 'Nominate'}
            onPress={save}
            busy={saving}
            disabled={picks.length === 0 && slot.nominated === 0}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two,
  },
  nominee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 12,
    borderWidth: 2,
  },
  flex: {
    flex: 1,
  },
});
