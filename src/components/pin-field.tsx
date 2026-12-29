import { TextField } from '@/components/ui';

/** Four numbers, hidden as they are typed and never offered to a password manager. */
export function PinField({ label, value, onChange }: { label: string; value: string; onChange: (pin: string) => void }) {
  return (
    <TextField
      label={label}
      accessibilityLabel={label}
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 4))}
      keyboardType="number-pad"
      maxLength={4}
      secureTextEntry
      autoComplete="off"
      textContentType="oneTimeCode"
      importantForAutofill="no"
    />
  );
}
