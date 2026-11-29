import { useCallback, useMemo } from 'react';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { psychologistApi } from '@/api/psychologist';
import { Notice, PagedList, Section, Skeleton, Text } from '@/design-system';
import { medicationLastChange, medicationNotice } from '@/medication/medication';
import { MedicationDetails } from '@/medication/medication-details';
import { MedicationForm } from '@/psychologist/medication-form';
import { collectPages } from '@/psychologist/resource';
import { Card, ErrorNotice, Page, useResource } from '@/psychologist/ui';

export default function PatientMedications() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const patientId = Number(id);
  const record = useResource(async () => {
    const patient = await psychologistApi.patient(patientId);
    const medications = await collectPages((page) => psychologistApi.medications({ bond_id: patient.bond_id, page, per_page: 50 }));
    return { patient, medications };
  }, id);
  const { data, reload, revalidate } = record;
  // A confirmação ou a recusa do paciente chega enquanto o psicólogo está em outra tela.
  useFocusEffect(useCallback(() => { void revalidate(); }, [revalidate]));
  const name = data?.patient.patient.name;
  const headerOptions = useMemo(() => ({ title: name }), [name]);

  return <Page header={<Notice text={medicationNotice(data?.medications ?? [])} />} onRefresh={async () => { await reload(); }}>
    {name ? <Stack.Screen options={headerOptions} /> : null}
    {record.loading && !data ? <Skeleton /> : null}
    <ErrorNotice error={record.error} retry={reload} />
    {data ? <>
      <Section title="Medicação em uso">
        {data.medications.length === 0 ? <Text color="textSecondary">Nenhuma medicação registrada.</Text> : null}
        <PagedList tone="psychologist" items={data.medications} renderItem={(medication) => <Card key={medication.id}>
          <MedicationDetails medication={medication} />
          <Text variant="small">{medicationLastChange(medication, 'psychologist')}</Text>
          {medication.refusal_reason ? <Text>Motivo da recusa: {medication.refusal_reason}</Text> : null}
          {/* CA-39.3: não há reativação, só um novo registro. */}
          {medication.status === 'suspended' || medication.status === 'refused'
            ? <Text variant="small" color="textSecondary">Para retomar, é preciso um novo registro, que o paciente confirma.</Text> : null}
        </Card>} />
      </Section>
      {data.patient.bond_status === 'active'
        ? <MedicationForm key={data.patient.bond_id} bondId={data.patient.bond_id} onCreated={() => { void reload(); }} />
        : <Text color="textSecondary">Vínculo encerrado. A medicação está disponível somente para leitura.</Text>}
    </> : null}
  </Page>;
}
