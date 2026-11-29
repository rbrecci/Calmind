import { useRef, useState } from 'react';

import { patientApi } from '@/api/patient';
import { Button, formatDate, StatusTag, Text } from '@/design-system';
import { loadAiConsent, revokeAiConsent } from '@/patient/ai-consent';
import { errorMessage } from '@/patient/presentation';
import { Card, ConfirmationDialog, Feedback, PatientPage } from '@/patient/ui';
import { usePatientData } from '@/patient/use-patient-data';

const load = () => loadAiConsent(patientApi);

// Consentimento próprio da IA (RF-04). Não é o portão do app: recusar ou revogar não bloqueia nada.
export default function AiConsent() {
  const { data, loading, error, reload } = usePatientData(load);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [revoking, setRevoking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const term = data?.term;

  async function change(action: () => Promise<unknown>) {
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setActionError(null);
    try { await action(); setRevoking(false); }
    catch (e) { setActionError(errorMessage(e)); }
    finally { await reload(); submitting.current = false; setBusy(false); }
  }

  return <PatientPage>
    <Feedback loading={loading && data === null} error={error} retry={() => void reload()} initial skeleton="detail" />
    {data && !error ? <>
      <Card>
        <Text variant="h5">Como a IA usa os seus relatos</Text>
        <Text>Só os relatos que você marcou como compartilhados são resumidos.</Text>
        <Text>O resumo é feito apenas quando o seu psicólogo pede, nunca sozinho.</Text>
        <Text>Relato privado nunca vai para a IA.</Text>
      </Card>
      {term ? <>
        <StatusTag kind={term.accepted ? 'positive' : 'neutral'} label={term.accepted ? 'Autorizado' : 'Não autorizado'} />
        <Text>{term.body}</Text>
        <Text variant="small" color="textSecondary">Versão {term.version}, vigente desde {formatDate(term.effective_from)}</Text>
        {!term.accepted
          ? <Button tone="patient" icon="check" label={busy ? 'Aguarde...' : 'Aceitar'} disabled={busy}
            onPress={() => void change(() => patientApi.acceptConsent(term.id))} />
          : <Button tone="patient" variant="destructive" icon="x" label="Revogar" disabled={busy}
            onPress={() => { setRevoking(true); setActionError(null); }} />}
        {revoking ? <ConfirmationDialog title="Revogar autorização" kind="destructive" busy={busy} error={actionError}
          message="Revogar a autorização? A partir de agora nenhum resumo novo pode ser gerado."
          confirm={() => void change(() => revokeAiConsent(patientApi, term))}
          cancel={() => { setRevoking(false); setActionError(null); }} /> : null}
      </> : <Text>Ainda não há um termo de uso de IA publicado. Sem ele, nenhum relato é enviado à IA.</Text>}
      {actionError && !revoking ? <Text accessibilityRole="alert" color="error">{actionError}</Text> : null}
    </> : null}
  </PatientPage>;
}
