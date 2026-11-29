import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { patientApi } from '@/api/patient';
import type { Message } from '@/api/patient/types';
import { Button, EmptyState, formatDate, formatDateTime, formatTime, formatUnread, groupMessagesByDay, ListItem, MessageBubble, MessageComposer, MessageDay, OlderMessages, SkipInitialAppear, Spacing, Text, useOlderMessages } from '@/design-system';
import { bondsWithConversation, selectBond } from '@/patient/bonds';
import { deliverMessage, historyFor, lastOwnMessageId, watchConversation, type ConversationHistory } from '@/patient/conversation';
import { loadPatientPages } from '@/patient/load-pages';
import { NoBond } from '@/patient/no-bond';
import { Card, Feedback, PatientPage } from '@/patient/ui';
import { usePatientData } from '@/patient/use-patient-data';

const loadBonds = () => loadPatientPages(patientApi.bonds);

export default function Chat() {
  const { bondId } = useLocalSearchParams<{ bondId?: string }>();
  const bonds = usePatientData(loadBonds);
  const bond = bondId ? bonds.data?.find((b) => b.id === Number(bondId)) : selectBond(bonds.data ?? []);
  const id = bond?.id;
  const name = bond?.psychologist.name;
  // R1: um título só, no cabeçalho. O nome da profissional entra no lugar de "Conversa" quando há
  // vínculo; a aba continua "Conversa" pelo `tabBarLabel` do layout.
  const headerOptions = useMemo(() => ({ title: name ?? 'Conversa' }), [name]);
  // A lista da tela leva o vínculo a que pertence: nunca aparece sob outra conversa.
  const [view, setView] = useState<{ bondId: number; messages: Message[]; hasOlder: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [failed, setFailed] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const lifecycle = useRef({ active: false, generation: 0, bondId: 0 });
  const watcher = useRef<ReturnType<typeof watchConversation> | null>(null);
  const history = useRef<ConversationHistory | null>(null);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    const scope = lifecycle.current;
    if (scope.bondId !== id) { setDraft(''); setFailed(null); setSendError(null); scope.bondId = id; }
    scope.generation++;
    scope.active = true;
    setSending(false);
    setError(null);
    // Voltar ao foco não apaga a conversa nem baixa o histórico de novo.
    const known = historyFor(history.current, id);
    history.current = known;
    const conversation = watchConversation(patientApi, id, (messages) => {
      const hasOlder = known.firstPage > 1;
      setView((current) => current?.bondId === id && current.messages === messages && current.hasOlder === hasOlder
        ? current : { bondId: id, messages, hasOlder });
      setError(null);
    }, setError, known);
    watcher.current = conversation;
    return () => { scope.active = false; conversation.stop(); watcher.current = null; };
  }, [id]));
  async function send(body: string) {
    if (!id || sending) return;
    const generation = lifecycle.current.generation;
    setSending(true); setSendError(null);
    const result = await deliverMessage(patientApi, id, body);
    if (generation !== lifecycle.current.generation) return;
    setSending(false);
    if (!lifecycle.current.active) return;
    if (result.status === 'sent') {
      watcher.current?.add(result.message); setDraft(''); setFailed(null);
    } else { setFailed(result.body); setSendError(result.error); }
  }
  const shown = view && view.bondId === id ? view : null;
  const messages = shown?.messages ?? [];
  const loading = !shown && !error;
  const older = useOlderMessages(() => watcher.current?.older(), String(messages.at(-1)?.id ?? 0));
  const conversations = bondsWithConversation(bonds.data ?? []);
  const statusId = lastOwnMessageId(messages);
  const composer = bond?.status === 'active' ? failed !== null ? <Card>
    <Text accessibilityRole="alert" color="error">Não enviada. {sendError}</Text>
    <Text>{failed}</Text>
    <Button tone="patient" icon="arrow-clockwise" label="Reenviar" disabled={sending} onPress={() => void send(failed)} />
    <Button tone="patient" variant="secondary" icon="pencil" label="Editar mensagem" disabled={sending} onPress={() => { setDraft(failed); setFailed(null); setSendError(null); }} />
  </Card> : <MessageComposer tone="patient" value={draft} onChangeText={setDraft} sending={sending}
    onSend={() => void send(draft)} /> : undefined;
  // Pedido que nunca virou vínculo não tem conversa: para a tela, é o mesmo que não ter vínculo.
  const noBond = bonds.data !== null && !bonds.error && (!bond || (!bondId && !conversations.length));
  return <PatientPage footer={composer} stickToEnd={!noBond && older.follows}>
    <Tabs.Screen options={headerOptions} />
    <Feedback loading={bonds.loading && bonds.data === null} error={bonds.error} retry={() => void bonds.reload()} initial skeleton="chat" />
    {noBond ? <NoBond illustration="conversa" title="Nenhuma conversa ainda" description="A conversa abre quando um psicólogo aceitar o vínculo." /> : null}
    {/* A aba abre a conversa do vínculo atual; as anteriores continuam alcançáveis daqui. */}
    {conversations.length > 1 ? conversations.map((b) => {
      const title = `${b.status === 'active' ? 'Conversa' : 'Conversa anterior'} com ${b.psychologist.name}`;
      const since = b.status === 'active' ? undefined : formatDate(b.requested_at);
      return <ListItem key={b.id} tone="patient" icon="chat" title={title} description={since} badge={b.unread_messages || undefined}
        accessibilityLabel={[title, formatUnread(b.unread_messages), since].filter(Boolean).join(', ')}
        onPress={() => router.setParams({ bondId: String(b.id) })} />;
    }) : null}
    {bond && !noBond ? <>
      {bond.status !== 'active' ? <Text>Este vínculo não está ativo. Conversa somente para leitura.</Text> : null}
      <Feedback loading={loading} error={error} retry={() => void watcher.current?.refresh()} initial skeleton="chat" />
      {!loading && !messages.length && !error ? <EmptyState illustration="conversa" title="Nenhuma mensagem ainda" /> : null}
      {shown?.hasOlder ? <OlderMessages tone="patient" busy={older.busy} failed={older.failed} onPress={older.press} /> : null}
      {/* O histórico monta junto com a primeira leva: o que já estava na conversa aparece parado,
          e só a mensagem que chega ou é enviada depois entra animada. */}
      {!loading || messages.length ? <SkipInitialAppear><View accessibilityLiveRegion="polite" style={{ gap: Spacing.three }}>
        {groupMessagesByDay(messages).map((day) => <MessageDay key={day.key} label={day.label}>
          {day.messages.map((message) => {
            // A hora vai no balão e o dia no separador; o "Lida" só na última minha.
            const status = message.id === statusId ? (message.read_at ? 'Lida' : 'Enviada') : null;
            const meta = [formatTime(message.sent_at), status].filter(Boolean).join(' · ');
            // Numa conversa a dois o lado e a cor já dizem quem falou; o nome fica só para o leitor de tela.
            return <MessageBubble key={message.id} tone="patient" mine={message.mine} body={message.body} meta={meta}
              accessibilityLabel={`${message.mine ? 'Você' : bond.psychologist.name}: ${message.body}. ${[formatDateTime(message.sent_at), status].filter(Boolean).join(' · ')}`} />;
          })}
        </MessageDay>)}
      </View></SkipInitialAppear> : null}
    </> : null}
  </PatientPage>;
}

