import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback, useMemo, useRef, useState } from 'react';

import type { AttachmentUpload } from '@/api';
import { patientApi } from '@/api/patient';
import type { Message } from '@/api/patient/types';
import { Button, ConversationList, EmptyState, formatDate, formatDateTime, formatTime, formatUnread, ListItem, MessageBubble, Screen, Skeleton, Text, type ConversationListHandle } from '@/design-system';
import { messageDescription } from '@/conversation/attachment';
import { useStopAudioOnLeave } from '@/conversation/audio';
import { ChatComposer } from '@/conversation/chat-composer';
import { MessageAttachmentView, UploadPreview } from '@/conversation/message-attachment';
import { lastOwnMessageId } from '@/conversation/message-window';
import { bondsWithConversation, selectBond } from '@/patient/bonds';
import { deliverMessage, historyFor, watchConversation, type ConversationHistory } from '@/patient/conversation';
import { loadPatientPages } from '@/patient/load-pages';
import { NoBond } from '@/patient/no-bond';
import { Card, Feedback } from '@/patient/ui';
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
  const [attachment, setAttachment] = useState<AttachmentUpload | null>(null);
  const [failed, setFailed] = useState<{ body: string; attachment?: AttachmentUpload } | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const currentBond = useRef(0);
  const watcher = useRef<ReturnType<typeof watchConversation> | null>(null);
  const history = useRef<ConversationHistory | null>(null);
  const list = useRef<ConversationListHandle>(null);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    if (currentBond.current !== id) {
      setDraft(''); setAttachment(null); setFailed(null); setSendError(null); setSending(false);
      currentBond.current = id;
    }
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
    return () => { conversation.stop(); watcher.current = null; };
  }, [id]));
  useStopAudioOnLeave(id);
  async function send(body: string, file?: AttachmentUpload) {
    if (!id || sending) return;
    // O anexo continua à vista enquanto vai, inclusive o áudio enviado direto do gravador.
    setSending(true); setSendError(null); setAttachment(file ?? null);
    // Quem envia quer ver o que enviou, mesmo estando lá em cima.
    list.current?.showLatest();
    const result = await deliverMessage(patientApi, id, body, file);
    // Anexo demora: a resposta vale mesmo com a aba fora de foco, só não em outra conversa.
    if (currentBond.current !== id) return;
    setSending(false); setAttachment(null);
    if (result.status === 'sent') {
      watcher.current?.add(result.message); setDraft(''); setFailed(null);
    } else { setFailed({ body: result.body, attachment: result.attachment }); setSendError(result.error); }
  }
  const shown = view && view.bondId === id ? view : null;
  const messages = shown?.messages ?? [];
  const loading = !shown && !error;
  const conversations = bondsWithConversation(bonds.data ?? []);
  const statusId = lastOwnMessageId(messages);
  const composer = bond?.status === 'active' ? failed !== null ? <Card>
    <Text accessibilityRole="alert" color="error">Não enviada. {sendError}</Text>
    {failed.attachment ? <UploadPreview tone="patient" upload={failed.attachment} /> : null}
    {failed.body ? <Text>{failed.body}</Text> : null}
    <Button tone="patient" icon="arrow-clockwise" label="Reenviar" disabled={sending} onPress={() => void send(failed.body, failed.attachment)} />
    <Button tone="patient" variant="secondary" icon="pencil" label="Editar mensagem" disabled={sending}
      onPress={() => { setDraft(failed.body); setAttachment(failed.attachment ?? null); setFailed(null); setSendError(null); }} />
  </Card> : <ChatComposer tone="patient" value={draft} onChangeText={setDraft} sending={sending}
    attachment={attachment} onChangeAttachment={setAttachment} onSend={(file) => void send(draft, file)} /> : undefined;
  // Pedido que nunca virou vínculo não tem conversa: para a tela, é o mesmo que não ter vínculo.
  const noBond = bonds.data !== null && !bonds.error && (!bond || (!bondId && !conversations.length));
  const readOnly = Boolean(bond) && !noBond && bond?.status !== 'active';
  // A aba abre a conversa do vínculo atual; as anteriores continuam alcançáveis acima dela.
  const others = conversations.length > 1;
  const notices = bonds.error || others || readOnly || error && bond && !noBond ? <>
    <Feedback loading={false} error={bonds.error} retry={() => void bonds.reload()} />
    {others ? conversations.map((b) => {
      const title = `${b.status === 'active' ? 'Conversa' : 'Conversa anterior'} com ${b.psychologist.name}`;
      const since = b.status === 'active' ? undefined : formatDate(b.requested_at);
      return <ListItem key={b.id} tone="patient" icon="chat" title={title} description={since} badge={b.unread_messages || undefined}
        accessibilityLabel={[title, formatUnread(b.unread_messages), since].filter(Boolean).join(', ')}
        onPress={() => router.setParams({ bondId: String(b.id) })} />;
    }) : null}
    {readOnly ? <Text>Este vínculo não está ativo. Conversa somente para leitura.</Text> : null}
    {bond && !noBond ? <Feedback loading={false} error={error} retry={() => void watcher.current?.refresh()} /> : null}
  </> : undefined;
  const waiting = bonds.loading && bonds.data === null || Boolean(bond) && !noBond && loading;
  const placeholder = waiting ? <Skeleton variant="chat" />
    : noBond ? <NoBond illustration="conversa" title="Nenhuma conversa ainda" description="A conversa abre quando um psicólogo aceitar o vínculo." />
      : bond && !error ? <EmptyState illustration="conversa" title="Nenhuma mensagem ainda" /> : null;
  // A hora vai no balão e o dia no separador; o "Lida" só na última minha.
  const statusOf = (message: Message) => message.id === statusId ? (message.read_at ? 'Lida' : 'Enviada') : null;
  // Numa conversa a dois o lado e a cor já dizem quem falou; o nome fica só para o leitor de tela.
  const spoken = (message: Message) => messageDescription(message.mine ? 'Você' : bond?.psychologist.name, message,
    [formatDateTime(message.sent_at), statusOf(message)].filter(Boolean).join(' · '));
  return <Screen footer={composer} edgeToEdge>
    <Tabs.Screen options={headerOptions} />
    <ConversationList key={id ?? 0} ref={list} tone="patient" messages={noBond ? [] : messages} ready={shown !== null}
      hasOlder={shown?.hasOlder ?? false} loadOlder={() => watcher.current?.older()} announceArrival={spoken}
      notices={notices} placeholder={placeholder}
      renderMessage={(message, entering) => <MessageBubble tone="patient" mine={message.mine} body={message.body} animate={entering}
        meta={[formatTime(message.sent_at), statusOf(message)].filter(Boolean).join(' · ')} accessibilityLabel={spoken(message)}>
        {message.attachment ? <MessageAttachmentView tone="patient" messageId={message.id} attachment={message.attachment} /> : null}
      </MessageBubble>} />
  </Screen>;
}

