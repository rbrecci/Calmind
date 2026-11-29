import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, useWindowDimensions } from 'react-native';

import { patientApi } from '@/api/patient';
import type { Visibility } from '@/api/patient/types';
import { Button, ChoiceGroup, Text, TextField } from '@/design-system';
import { errorMessage } from '@/patient/presentation';
import { PatientPage } from '@/patient/ui';
import { useDictation } from '@/patient/use-dictation';

const VISIBILITY_OPTIONS = [
  { value: 'shared', label: 'Compartilhado' },
  { value: 'private', label: 'Só para mim' },
] as const;

const BODY_LIMIT = 10000;

const DICTATION_STATUS = {
  idle: null,
  starting: 'Abrindo o microfone...',
  listening: 'Ouvindo. O ditado para sozinho quando você faz uma pausa.',
  stopping: 'Finalizando o ditado...',
} as const;

export default function NewReport() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const [visibility, setVisibility] = useState<Visibility>('shared');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dictation = useDictation(setBody, BODY_LIMIT);
  function toggleDictation() {
    if (dictation.active) { dictation.stop(); return; }
    Keyboard.dismiss();
    dictation.start(body);
  }
  async function save() {
    setBusy(true); setError(null);
    try { await patientApi.createReport({ body, visibility }); router.dismissTo('/reports'); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  // O ditado fica no rodapé: o botão de parar continua à vista enquanto o texto cresce.
  const footer = <>
    {dictation.supported ? <>
      <Button tone="patient" variant="secondary" icon={dictation.active ? 'stop' : 'microphone'}
        label={dictation.active ? 'Parar ditado' : 'Ditar relato'} selected={dictation.active} disabled={busy} onPress={toggleDictation} />
      {/* O andamento não é anunciado sozinho: o microfone ouviria a voz do leitor de tela. */}
      {DICTATION_STATUS[dictation.status] ? <Text variant="small">{DICTATION_STATUS[dictation.status]}</Text> : null}
      {dictation.message ? <Text variant="small" color="error" accessibilityRole="alert">{dictation.message}</Text> : null}
      {/* Dado de saúde que sai do Calmind: a pessoa lê antes de tocar. */}
      <Text variant="small" color="textSecondary">A fala é processada pelo serviço de voz do aparelho (em geral, o do Google), fora do Calmind.</Text>
    </> : null}
    <Button tone="patient" icon="floppy-disk" label={busy ? 'Salvando...' : 'Salvar relato'} disabled={busy || dictation.active || !body.trim()} onPress={() => void save()} />
  </>;
  return <PatientPage footer={footer}>
    <ChoiceGroup variant="segmented" tone="patient" label="Quem pode ver" value={visibility} onChange={setVisibility}
      options={VISIBILITY_OPTIONS} disabled={busy} />
    {/* Fica mesmo contra a R1: é quem lê um dado de saúde, e a pessoa decide olhando para isso. */}
    <Text variant="small" color="textSecondary">
      {visibility === 'shared' ? 'Seu profissional poderá ler este relato. Você pode parar de compartilhar depois.' : 'Só você poderá ler este relato.'}
    </Text>
    <TextField label="Seu relato" accessibilityLabel="Texto do relato" value={body} onChangeText={setBody}
      multiline numberOfLines={Math.max(8, Math.min(18, Math.floor((height - (dictation.supported ? 470 : 350)) / 24)))} maxLength={BODY_LIMIT}
      editable={!busy && !dictation.active} error={error ?? undefined} />
  </PatientPage>;
}
