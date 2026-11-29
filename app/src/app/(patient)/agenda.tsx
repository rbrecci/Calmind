import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { patientApi } from '@/api/patient';
import { ChoiceGroup, EmptyState, formatTime, formatWeekdayDate, Icon, PagedList, RoleColors, Spacing, StatusTag, statusTagKind, Text } from '@/design-system';
import { agendaRows, appointmentStatus, calendarDays, groupAppointments } from '@/patient/agenda';
import { loadPatientPages } from '@/patient/load-pages';
import { NoBond } from '@/patient/no-bond';
import { Card, Feedback, PatientPage } from '@/patient/ui';
import { usePatientData } from '@/patient/use-patient-data';

async function loadAgenda() {
  const [appointments, bonds] = await Promise.all([loadPatientPages(patientApi.appointments), loadPatientPages(patientApi.bonds)]);
  return { appointments, active: bonds.some((b) => b.status === 'active') };
}

const TABS = [
  { value: 'upcoming', label: 'Próximas' },
  { value: 'past', label: 'Anteriores' },
] as const;

export default function Agenda() {
  const { data, loading, error, reload } = usePatientData(loadAgenda);
  const [month, setMonth] = useState(() => new Date());
  const appointments = data?.appointments ?? [];
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const rows = agendaRows(groupAppointments(appointments)[tab]);
  return <PatientPage onRefresh={reload}>
    <Feedback loading={loading && data === null} error={error} retry={() => void reload()} initial skeleton="calendar" />
    {data && !error && appointments.length ? <View style={styles.calendar}>
      <View style={styles.monthRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={styles.monthButton}>
          <Icon name={'caret-left'} />
        </Pressable>
        <Text variant="h5" accessibilityRole="header">{month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={styles.monthButton}>
          <Icon name={'caret-right'} />
        </Pressable>
      </View>
      <View style={styles.grid}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, index) => <View key={`weekday-${index}`} style={styles.cell}><Text variant="small" color="textSecondary">{day}</Text></View>)}
        {calendarDays(month, appointments).map((entry, index) => <View key={index} style={styles.cell}>
          {entry ? <View accessible accessibilityLabel={`${entry.day} de ${month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}${entry.hasAppointment ? ', com consulta' : ''}`} style={[styles.day, entry.hasAppointment && styles.marked]}>
            <Text variant="small">{entry.day}</Text>
          </View> : null}
        </View>)}
      </View>
    </View> : null}
    {data && !appointments.length && !error ? data.active
      ? <EmptyState illustration="agenda" title="Nenhuma consulta por enquanto" description="As consultas marcadas pelo seu psicólogo aparecem aqui." />
      : <NoBond illustration="agenda" title="Nenhuma consulta por aqui" description="A agenda é liberada quando você tem vínculo com um psicólogo." /> : null}
    {!error && appointments.length ? <>
      <ChoiceGroup variant="tabs" tone="patient" label="Consultas" value={tab} onChange={setTab} options={TABS} />
      {rows.length ? <PagedList key={tab} tone="patient" items={rows} renderItem={({ appointment: a, header }) => <Fragment key={a.id}>
        {header ? <Text color="textSecondary">{formatWeekdayDate(header)}</Text> : null}
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two }}>
            <Icon name="clock" size={20} />
            <Text variant="h5">{formatTime(a.scheduled_at)}</Text>
            <StatusTag kind={statusTagKind(a.status)} label={appointmentStatus(a.status)} />
          </View>
          <Text color="textSecondary">{a.psychologist.name} · {a.modality === 'online' ? 'Online' : a.modality === 'presencial' ? 'Presencial' : 'Modalidade a combinar'}</Text>
          {a.notes ? <Text>{a.notes}</Text> : null}
        </Card>
      </Fragment>} /> : <Text color="textSecondary">{tab === 'upcoming' ? 'Nenhuma consulta próxima.' : 'Nenhuma consulta anterior.'}</Text>}
    </> : null}
  </PatientPage>;
}

const styles = StyleSheet.create({
  calendar: { gap: Spacing.two },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.2857%', minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  marked: { backgroundColor: RoleColors.patient.tint },
});
