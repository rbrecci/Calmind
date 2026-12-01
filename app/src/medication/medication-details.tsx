import { View } from 'react-native';

import type { Medication } from '@/api/types';
import { Spacing, StatusTag, Text } from '@/design-system';
import { medicationStatus, scheduleLines } from './medication';

// O mesmo registro, escrito igual nos dois lados: nome e situação, dose, horários e origem.
export function MedicationDetails({ medication }: { medication: Medication }) {
  const status = medicationStatus(medication.status);
  return <View style={{ gap: Spacing.one }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two }}>
      <Text variant="h5">{medication.name}</Text>
      <StatusTag kind={status.kind} label={status.label} />
    </View>
    {medication.dosage ? <Text>{medication.dosage}</Text> : null}
    {scheduleLines(medication.schedules).map((line) => <Text key={line}>{line}</Text>)}
    <Text variant="small" color="textSecondary">Origem da prescrição: {medication.prescription_source}</Text>
  </View>;
}
