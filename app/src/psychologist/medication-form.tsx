import { useRef, useState } from 'react';
import { View } from 'react-native';

import { psychologistApi } from '@/api/psychologist';
import { Chip, Spacing, Text } from '@/design-system';
import { WEEKDAYS } from '@/medication/medication';
import { buildMedicationInput, medicationServerErrors, type MedicationFormErrors, type MedicationFormValues } from '@/psychologist/medication-input';
import { Action, Card, ErrorNotice, Field } from '@/psychologist/ui';

const EMPTY: MedicationFormValues = { name: '', dosage: '', source: '', days: [], times: '' };
const DAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function MedicationForm({ bondId, onCreated }: { bondId: number; onCreated: () => void }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<MedicationFormErrors>({});
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const set = (change: Partial<MedicationFormValues>) => { setValues((current) => ({ ...current, ...change })); setSaved(false); };

  async function save() {
    if (submitting.current) return;
    const built = buildMedicationInput(bondId, values);
    setErrors(built.errors ?? {}); setError(null); setSaved(false);
    if (!built.input) return;
    submitting.current = true; setBusy(true);
    try {
      await psychologistApi.createMedication(built.input);
      setValues(EMPTY); setSaved(true);
      onCreated();
    } catch (failure) {
      setError(failure); setErrors(medicationServerErrors(failure));
    } finally {
      submitting.current = false; setBusy(false);
    }
  }

  return <Card>
    <Text variant="h5">Registrar medicação em uso</Text>
    <Text color="textSecondary">O lembrete de adesão só vale depois que o paciente confirmar.</Text>
    <Field label="Nome" value={values.name} onChangeText={(name) => set({ name })} maxLength={150} error={errors.name} editable={!busy} />
    <Field label="Dose (opcional)" value={values.dosage} onChangeText={(dosage) => set({ dosage })} maxLength={100} error={errors.dosage} editable={!busy} />
    <Field label="Origem da prescrição" placeholder="Médico responsável" value={values.source} onChangeText={(source) => set({ source })}
      maxLength={200} error={errors.source} editable={!busy} />
    <Text variant="small">Dias da semana</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
      {WEEKDAYS.map((label, day) => <Chip key={label} tone="psychologist" label={label} accessibilityLabel={DAY_NAMES[day]}
        selected={values.days.includes(day)} disabled={busy}
        onPress={() => set({ days: values.days.includes(day) ? values.days.filter((item) => item !== day) : [...values.days, day] })} />)}
    </View>
    {errors.days ? <Text variant="small" color="error" accessibilityRole="alert">{errors.days}</Text> : null}
    <Field label="Horários" placeholder="08:00, 20:30" value={values.times} onChangeText={(times) => set({ times })} error={errors.times} editable={!busy} />
    <ErrorNotice error={error} />
    {saved ? <Text accessibilityRole="alert">Registro enviado para o paciente confirmar.</Text> : null}
    <Action icon="floppy-disk" label="Registrar" loading={busy} onPress={() => { void save(); }} />
  </Card>;
}
