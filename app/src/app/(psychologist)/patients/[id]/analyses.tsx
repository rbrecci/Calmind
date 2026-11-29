import { useCallback, useMemo, useRef, useState } from 'react';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { psychologistApi } from '@/api/psychologist';
import type { Analysis } from '@/api/psychologist/types';
import { ChoiceGroup, formatShortDate, Notice, PagedList, Section, Skeleton, StatusTag, Text } from '@/design-system';
import { analysisPeriod, PERIOD_OPTIONS, requestErrorMessage, reviewError, summaryError } from '@/psychologist/analysis';
import { AnalysisCard } from '@/psychologist/analysis-card';
import { collectPages } from '@/psychologist/resource';
import { Action, Card, ErrorNotice, Field, Page, useConfirmation, useResource } from '@/psychologist/ui';

export default function PatientAnalyses() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const patientId = Number(id);
  const record = useResource(async () => {
    const patient = await psychologistApi.patient(patientId);
    const analyses = await collectPages((page) => psychologistApi.analyses({ bond_id: patient.bond_id, page, per_page: 50 }));
    return { patient, analyses };
  }, id);
  const { data, reload, revalidate } = record;
  useFocusEffect(useCallback(() => { void revalidate(); }, [revalidate]));
  const name = data?.patient.patient.name;
  const headerOptions = useMemo(() => ({ title: name }), [name]);

  const [days, setDays] = useState<number>(7);
  // A sugestão vive só nesta tela: saindo sem confirmar, o app não a busca de novo (CA-42.2).
  const [suggestion, setSuggestion] = useState<Analysis | null>(null);
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string>();
  const [message, setMessage] = useState<string | null>(null);
  const [working, setWorking] = useState<'generate' | 'confirm' | 'discard' | null>(null);
  const submitting = useRef(false);
  const { ask, confirmation } = useConfirmation();

  async function run(kind: 'generate' | 'confirm' | 'discard', action: () => Promise<void>) {
    if (submitting.current) return;
    submitting.current = true; setWorking(kind); setMessage(null);
    try { await action(); }
    catch (failure) {
      if (kind === 'generate') { setMessage(requestErrorMessage(failure)); return; }
      const { expired, message: text } = reviewError(failure);
      setMessage(text);
      if (expired) { setSuggestion(null); void reload(); }
    } finally { submitting.current = false; setWorking(null); }
  }

  // Único ponto que aciona a IA, e só pelo toque no botão (CA-41.2).
  const generate = (bondId: number) => run('generate', async () => {
    const result = await psychologistApi.requestAnalysis({ bond_id: bondId, ...analysisPeriod(days) });
    setSuggestion(result); setDraft(result.summary); setDraftError(undefined);
  });

  function confirm(analysis: Analysis) {
    const invalid = summaryError(draft);
    setDraftError(invalid ?? undefined);
    if (invalid) return;
    void run('confirm', async () => {
      await psychologistApi.confirmAnalysis(analysis.id, draft);
      setSuggestion(null);
      await reload();
    });
  }

  const discard = (analysis: Analysis) => run('discard', async () => {
    await psychologistApi.discardAnalysis(analysis.id);
    setSuggestion(null);
  });

  const active = data?.patient.bond_status === 'active';
  return <Page header={suggestion ? <Notice text={suggestion.label} /> : undefined}>
    {name ? <Stack.Screen options={headerOptions} /> : null}
    {record.loading && !data ? <Skeleton /> : null}
    <ErrorNotice error={record.error} retry={reload} />
    {suggestion ? <Card>
      <Text variant="h5">Revisar: {formatShortDate(suggestion.period_start)} a {formatShortDate(suggestion.period_end)}</Text>
      <StatusTag kind="attention" icon="sparkle" label="gerado por IA" />
      <Field label="Resumo" value={draft} onChangeText={setDraft} multiline numberOfLines={10} error={draftError} editable={!working} />
      <Text variant="small">A sugestão some em 60 minutos se não for confirmada.</Text>
      {message ? <Text color="error" accessibilityRole="alert">{message}</Text> : null}
      <Action icon="check" label="Confirmar" loading={working === 'confirm'} disabled={working !== null} onPress={() => confirm(suggestion)} />
      <Action variant="destructive" icon="trash" label="Descartar" loading={working === 'discard'} disabled={working !== null}
        onPress={() => ask('Descartar sugestão?', 'O texto é apagado e nada vai para o prontuário.', () => { void discard(suggestion); }, 'destructive')} />
    </Card> : null}
    {data && !suggestion ? active ? <Card>
      <Text variant="h5">Gerar resumo</Text>
      <ChoiceGroup tone="psychologist" label="Período, terminando hoje" options={PERIOD_OPTIONS} value={days} onChange={setDays} disabled={working !== null} />
      {working === 'generate' ? <>
        <Text accessibilityLiveRegion="polite">Gerando o resumo. Pode levar um pouco mais de um minuto.</Text>
        <Skeleton variant="detail" />
      </> : null}
      {message ? <Text color="error" accessibilityRole="alert">{message}</Text> : null}
      <Action icon="sparkle" label="Gerar resumo" loading={working === 'generate'} onPress={() => { void generate(data.patient.bond_id); }} />
    </Card> : <Text color="textSecondary">Vínculo encerrado. Os resumos estão disponíveis somente para leitura.</Text> : null}
    {data ? <Section title="Resumos confirmados">
      {data.analyses.length === 0 ? <Text color="textSecondary">Nenhum resumo confirmado.</Text> : null}
      <PagedList tone="psychologist" items={data.analyses}
        renderItem={(analysis) => <AnalysisCard key={analysis.id} analysis={analysis} readOnly={!active} onSaved={() => { void reload(); }} />} />
    </Section> : null}
    {confirmation}
  </Page>;
}
