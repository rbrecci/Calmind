import { useState } from 'react';

import { patientApi } from '@/api/patient';
import { Button, ChoiceGroup, EmptyState, ExpandableCard, PagedList, taskDeadlineTag, Text } from '@/design-system';
import { loadPatientPages } from '@/patient/load-pages';
import { NoBond } from '@/patient/no-bond';
import { errorMessage } from '@/patient/presentation';
import { splitTasks } from '@/patient/tasks';
import { Feedback, PatientPage } from '@/patient/ui';
import type { PatientTask } from '@/api';
import { usePatientData } from '@/patient/use-patient-data';

async function loadTasks() {
  const [tasks, bonds] = await Promise.all([loadPatientPages(patientApi.tasks), loadPatientPages(patientApi.bonds)]);
  return { tasks: splitTasks(tasks), bonds };
}

const TABS = [
  { value: 'pending', label: 'Pendentes' },
  { value: 'completed', label: 'Concluídas' },
] as const;

export default function Tasks() {
  const { data, loading, error, reload } = usePatientData(loadTasks);
  const [workingId, setWorkingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Um cartão aberto por vez. Antes de qualquer toque, abre a primeira pendente; tocar no aberto
  // fecha todos (`null`).
  const [openId, setOpenId] = useState<number | null | undefined>(undefined);
  const expandedId = openId === undefined ? data?.tasks.pending[0]?.id : openId;
  const [tab, setTab] = useState<'pending' | 'completed'>('pending');
  async function complete(id: number) {
    setWorkingId(id); setActionError(null);
    try { await patientApi.completeTask(id); await reload(); }
    catch (e) { setActionError(errorMessage(e)); } finally { setWorkingId(null); }
  }
  function renderTask(task: PatientTask) {
    const active = data?.bonds.some((b) => b.id === task.bond_id && b.status === 'active');
    const expanded = task.id === expandedId;
    const body = [
      task.description ? <Text key="description" color="textSecondary">{task.description}</Text> : null,
      !active ? <Text key="readonly" variant="small" color="textSecondary">Vínculo encerrado. Somente leitura.</Text> : null,
      active && task.status === 'pending' ? <Button key="complete" tone="patient" variant="secondary" icon="check-circle" label={workingId === task.id ? 'Concluindo...' : 'Marcar como concluída'}
        accessibilityLabel={`Marcar como concluída: ${task.title}`} disabled={workingId !== null || loading} onPress={() => void complete(task.id)} /> : null,
    ].filter(Boolean);
    // A aba ("Pendentes", "Concluídas") diz o estado; a etiqueta diz o prazo ou o dia em que foi feita.
    return <ExpandableCard key={task.id} icon={task.status === 'completed' ? 'check-circle' : 'list-checks'} title={task.title} tag={taskDeadlineTag(task)} muted={task.status === 'completed'}
      expanded={expanded} onToggle={() => setOpenId(expanded ? null : task.id)}>
      {body.length ? body : null}
    </ExpandableCard>;
  }
  return <PatientPage onRefresh={reload}>
    <Feedback loading={loading && data === null} error={error} retry={() => void reload()} initial />
    {actionError ? <Text accessibilityRole="alert" color="error">{actionError}</Text> : null}
    {/* Sem `!loading`: o vazio fica na tela enquanto a aba recarrega, como a lista fica, e a
        ilustração não refaz a entrada a cada visita. */}
    {data && !data.tasks.pending.length && !data.tasks.completed.length && !error ? data.bonds.some((b) => b.status === 'active')
      ? <EmptyState illustration="tarefas" title="Nenhuma tarefa por enquanto" description="Quando seu psicólogo enviar uma, ela aparece aqui." />
      : <NoBond illustration="tarefas" title="Nenhuma tarefa por aqui" description="As tarefas são enviadas pelo psicólogo com quem você tem vínculo." /> : null}
    {!error && data && (data.tasks.pending.length || data.tasks.completed.length) ? <>
      <ChoiceGroup variant="tabs" tone="patient" label="Tarefas" value={tab} onChange={setTab} options={TABS} />
      {data.tasks[tab].length ? <PagedList key={tab} tone="patient" items={data.tasks[tab]} renderItem={renderTask} />
        : <Text color="textSecondary">{tab === 'pending' ? 'Nenhuma tarefa pendente.' : 'Nenhuma tarefa concluída ainda.'}</Text>}
    </> : null}
  </PatientPage>;
}
