import { useRef, useState } from 'react';
import { View } from 'react-native';

import { psychologistApi } from '@/api/psychologist';
import type { Analysis } from '@/api/psychologist/types';
import { formatDateTime, formatShortDate, Spacing, StatusTag, Text } from '@/design-system';
import { previousVersions, summaryError } from '@/psychologist/analysis';
import { Action, Card, ErrorNotice, Field } from '@/psychologist/ui';

// Um resumo confirmado do histórico. Editar grava uma versão nova (CA-42.4).
export function AnalysisCard({ analysis, readOnly, onSaved }: { analysis: Analysis; readOnly: boolean; onSaved: () => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string>();
  const [error, setError] = useState<unknown>(null);
  const [versions, setVersions] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const previous = previousVersions(analysis);
  const period = `${formatShortDate(analysis.period_start)} a ${formatShortDate(analysis.period_end)}`;

  async function save() {
    if (submitting.current || draft === null) return;
    const invalid = summaryError(draft);
    setDraftError(invalid ?? undefined);
    if (invalid) return;
    submitting.current = true; setBusy(true); setError(null);
    try { await psychologistApi.editAnalysis(analysis.id, draft); setDraft(null); onSaved(); }
    catch (failure) { setError(failure); }
    finally { submitting.current = false; setBusy(false); }
  }

  return <Card>
    <Text variant="h5">{period}</Text>
    {/* O rótulo fica mesmo depois de editado: a origem continua sendo a sugestão. */}
    <StatusTag kind="neutral" icon="sparkle" label="gerado por IA" />
    <Text variant="small" color="textSecondary">Baseado apenas nos relatos compartilhados pelo paciente.</Text>
    {analysis.confirmed_at ? <Text variant="small" color="textSecondary">Confirmado em {formatDateTime(analysis.confirmed_at)}</Text> : null}
    {draft === null ? <Text selectable>{analysis.summary}</Text>
      : <Field label="Resumo" value={draft} onChangeText={setDraft} multiline numberOfLines={8} error={draftError} editable={!busy} />}
    <ErrorNotice error={error} />
    {readOnly ? null : draft === null
      ? <Action variant="secondary" icon="pencil" label="Editar" accessibilityLabel={`Editar resumo de ${period}`}
        onPress={() => { setDraft(analysis.summary); setDraftError(undefined); setError(null); }} />
      : <>
        <Action icon="floppy-disk" label="Salvar nova versão" loading={busy} onPress={() => { void save(); }} />
        <Action variant="secondary" icon="x" label="Cancelar edição" disabled={busy} onPress={() => { setDraft(null); setError(null); }} />
      </>}
    {previous.length ? <Action variant="secondary" icon="clock"
      label={versions ? 'Ocultar versões anteriores' : `Ver versões anteriores (${previous.length})`}
      onPress={() => setVersions(!versions)} /> : null}
    {versions ? previous.map((version) => <View key={version.id} style={{ gap: Spacing.one }}>
      <Text variant="small" color="textSecondary">Versão de {formatDateTime(version.edited_at)}</Text>
      <Text selectable>{version.body}</Text>
    </View>) : null}
  </Card>;
}
