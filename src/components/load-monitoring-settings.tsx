import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SaveStateLine } from '@/components/chat-group-settings';
import { WhyThisFlag } from '@/components/load-monitoring';
import { SettingSwitch } from '@/components/setting-switch';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipGroup } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { LOAD_CAVEAT, RATIO_CHOICES, type RatioChoice } from '@/lib/load-monitoring';
import { errorText, useSaveOnChange } from '@/lib/save-on-change';
import { supabase } from '@/lib/supabase';

export const LOAD_FLAGS_SAVED = 'Training load flags saved.';

/**
 * Club features > Training load flags. Admins pick only between published
 * values, each with its source (Matt, 28 October 2026): no numbers of the
 * club's own. Like the rest of Club features, each choice saves as it's made.
 */
export function LoadMonitoringSettings() {
  const [ratio, setRatio] = useState<RatioChoice | null>(null);
  const [hours, setHours] = useState(true);
  const { state, save } = useSaveOnChange();

  useEffect(() => {
    supabase
      .rpc('load_monitoring_settings')
      .maybeSingle()
      .then(({ data }) => {
        const settings = data as { ratio_flag: RatioChoice; hours_flag: boolean } | null;
        setRatio(settings?.ratio_flag ?? 'from_1_5');
        setHours(settings?.hours_flag ?? true);
      });
  }, []);

  /** Shows the flags at once and saves them both, as the database takes them together. */
  function change(next: { ratio?: RatioChoice; hours?: boolean }) {
    if (!ratio) return;
    const before = { ratio, hours };
    const after = { ratio, hours, ...next };
    if (after.ratio === before.ratio && after.hours === before.hours) return;
    setRatio(after.ratio);
    setHours(after.hours);
    save(
      () =>
        errorText(
          supabase.rpc('admin_set_load_monitoring', {
            p_ratio_flag: after.ratio,
            p_hours_flag: after.hours,
          }),
        ),
      () => {
        setRatio(before.ratio);
        setHours(before.hours);
      },
    );
  }

  if (!ratio) return null;
  const chosen = RATIO_CHOICES.find((c) => c.value === ratio);

  return (
    <View style={styles.section}>
      <ThemedText type="smallBold">Training load flags</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Prompts for coaches from the sessions athletes log under their check-in. Each choice is a
        value from a published study. Coaches see the flags for their own athletes; parents see
        when a coach has checked in; the Child Safety Officer sees patterns for under 18s.
      </ThemedText>
      <ChipGroup
        label="Flag a rise in load (last 7 days against the last 28)"
        options={RATIO_CHOICES.map((c) => ({ value: c.value, label: c.label }))}
        selected={[ratio]}
        onToggle={(value) => change({ ratio: value })}
      />
      {chosen ? (
        <ThemedText type="small" themeColor="textSecondary">
          {chosen.detail}
        </ThemedText>
      ) : null}
      <WhyThisFlag sources={['gabbett2016', 'impellizzeri2020']} label="Sources" />
      <Card style={styles.row}>
        <View style={styles.text}>
          <ThemedText type="smallBold">Hours over age (under 18s)</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Flag an athlete under 18 whose last 7 days add up to more hours of sport than their age
            in years (Jayanthi et al. 2015).
          </ThemedText>
        </View>
        <SettingSwitch
          label="Hours over age (under 18s)"
          value={hours}
          onValueChange={(on) => change({ hours: on })}
        />
      </Card>
      <WhyThisFlag sources={['jayanthi2015']} label="Source" />
      <ThemedText type="small" themeColor="textSecondary">
        {LOAD_CAVEAT}
      </ThemedText>
      {state.kind === 'idle' ? null : <SaveStateLine state={state} savedText={LOAD_FLAGS_SAVED} />}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1, gap: Spacing.half },
});
