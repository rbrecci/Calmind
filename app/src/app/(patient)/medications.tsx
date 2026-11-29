import { useRef, useState } from 'react';
import { View } from 'react-native';

import { patientApi } from '@/api/patient';
import type { Medication } from '@/api/types';
import { Button, EmptyState, formatTime, Notice, PagedList, Section, Spacing, StatusTag, Text, TextField } from '@/design-system';
import { medicationLastChange, medicationNotice } from '@/medication/medication';
import { MedicationDetails } from '@/medication/medication-details';
import { doseTime, intakeSlot, loadMedications, medicationView, refusalError } from '@/patient/medications';
import { errorMessage } from '@/patient/presentation';
import { Card, ConfirmationDialog, Feedback, PatientPage } from '@/patient/ui';
import { usePatientData } from '@/patient/use-patient-data';

const load = () => loadMedications(patientApi);

export default function Medications() {
  const { data, loading, error, reload } = usePatientData(load);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  // `key` diz em qual cartão o erro aparece, perto de quem foi tocado.
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [refusing, setRefusing] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [suspending, setSuspending] = useState<number | null>(null);
  const view = data ? medicationView(data.medications, data.doses, data.bonds) : null;
  const toSuspend = data?.medications.find((medication) => medication.id === suspending);

  async function act(key: string, action: () => Promise<unknown>) {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setFailure(null);
    try { await action(); setRefusing(null); setSuspending(null); }
    catch (e) { setFailure({ key, message: errorMessage(e) }); }
    // Recarrega também na falha: o 409 quer dizer que a situação mudou no servidor.
    finally { await reload(); submitting.current = false; setBusy(false); }
  }

  function startRefusal(id: number) {
    setRefusing(id); setReason(''); setReasonError(undefined); setFailure(null);
  }

  function refuse(medication: Medication) {
    const invalid = refusalError(reason);
    setReasonError(invalid ?? undefined);
    if (!invalid) void act(`confirm-${medication.id}`, () => patientApi.refuseMedication(medication.id, reason.trim()));
  }

  const failureAt = (key: string) => failure?.key === key
    ? <Text accessibilityRole="alert" color="error">{failure.message}</Text> : null;

  return <PatientPage header={<Notice text={medicationNotice(data?.medications ?? [])} />} onRefresh={reload}>
    <Feedback loading={loading && data === null} error={error} retry={() => void reload()} initial />
    {data && view && !error ? data.medications.length === 0
      ? <EmptyState illustration="tarefas" title="Nenhuma medicação registrada"
        description="Quando o seu psicólogo registrar uma medicação em uso, ela aparece aqui para você confirmar." />
      : <>
        {view.toConfirm.length ? <Section title="Para confirmar">
          {view.toConfirm.map((medication) => <Card key={medication.id}>
            <MedicationDetails medication={medication} />
            {refusing === medication.id ? <>
              <TextField label="Motivo da recusa" value={reason} onChangeText={setReason} multiline maxLength={2000}
                error={reasonError} editable={!busy} />
              <Button tone="patient" variant="destructive" icon="x" label="Enviar recusa" disabled={busy} onPress={() => refuse(medication)} />
              <Button tone="patient" variant="secondary" icon="caret-left" label="Cancelar" disabled={busy} onPress={() => setRefusing(null)} />
            </> : <>
              <Button tone="patient" icon="check" label="Confirmar" accessibilityLabel={`Confirmar ${medication.name}`} disabled={busy}
                onPress={() => void act(`confirm-${medication.id}`, () => patientApi.confirmMedication(medication.id))} />
              <Button tone="patient" variant="destructive" icon="x" label="Recusar" accessibilityLabel={`Recusar ${medication.name}`}
                disabled={busy} onPress={() => startRefusal(medication.id)} />
            </>}
            {failureAt(`confirm-${medication.id}`)}
          </Card>)}
        </Section> : null}

        <Section title="Doses de hoje">
          {view.doses.length === 0 ? <Text color="textSecondary">Nenhum horário para hoje.</Text> : null}
          {view.doses.map((dose) => {
            const key = `dose-${dose.medication_id}-${dose.scheduled_for}`;
            const time = doseTime(dose.scheduled_for);
            return <Card key={key}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two }}>
                <Text variant="h5">{time}</Text>
                <StatusTag kind={dose.taken ? 'positive' : 'neutral'} label={dose.taken ? 'Tomada' : 'Sem marcação'} />
              </View>
              <Text>{[dose.name, dose.dosage].filter(Boolean).join(' · ')}</Text>
              {dose.taken
                ? dose.marked_at ? <Text variant="small" color="textSecondary">Marcada às {formatTime(dose.marked_at)}</Text> : null
                : dose.future
                  ? <Text variant="small" color="textSecondary">O horário ainda não chegou.</Text>
                  : <Button tone="patient" icon="check" label="Tomei" accessibilityLabel={`Tomei ${dose.name} das ${time}`} disabled={busy}
                    onPress={() => void act(key, () => patientApi.markIntake(dose.medication_id, intakeSlot(dose.scheduled_for)))} />}
              {failureAt(key)}
            </Card>;
          })}
        </Section>

        <Section title="Minhas medicações">
          <PagedList tone="patient" items={data.medications} renderItem={(medication) => <Card key={medication.id}>
            <MedicationDetails medication={medication} />
            <Text variant="small" color="textSecondary">{medicationLastChange(medication, 'patient')}</Text>
            {medication.refusal_reason ? <Text>Motivo da recusa: {medication.refusal_reason}</Text> : null}
            {!view.canAct(medication) ? <Text variant="small" color="textSecondary">Vínculo encerrado: somente leitura.</Text> : null}
            {medication.status === 'active' && view.canAct(medication)
              ? <Button tone="patient" variant="destructive" icon="x" label="Suspender" accessibilityLabel={`Suspender ${medication.name}`}
                disabled={busy} onPress={() => { setSuspending(medication.id); setFailure(null); }} />
              : null}
          </Card>} />
        </Section>
      </> : null}
    {toSuspend ? <ConfirmationDialog title="Suspender medicação" kind="destructive" busy={busy}
      message={`Suspender ${toSuspend.name}? Os lembretes de adesão param, e o seu psicólogo vê a suspensão com a data. Para retomar será preciso um novo registro.`}
      error={failure?.key === `suspend-${toSuspend.id}` ? failure.message : null}
      confirm={() => void act(`suspend-${toSuspend.id}`, () => patientApi.suspendMedication(toSuspend.id))}
      cancel={() => { setSuspending(null); setFailure(null); }} /> : null}
  </PatientPage>;
}
