import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';

import { psychologistApi } from '@/api/psychologist';
import type { Message } from '@/api/psychologist/types';
import { Colors, ConversationList, EmptyState, formatDateTime, formatTime, MessageBubble, MessageComposer, Radius, RoleColors, Screen, Skeleton, Spacing, Text, type ConversationListHandle } from '@/design-system';
import { createChatController, type ChatState } from '@/psychologist/chat-state';
import { lastOwnMessageId } from '@/psychologist/domain';
import { Action, ErrorNotice, useResource } from '@/psychologist/ui';

export default function PatientChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const patientId = Number(id);
  const patient = useResource(useCallback(() => psychologistApi.patient(patientId), [patientId]), patientId);
  const [body, setBody] = useState('');
  const [state, setState] = useState<ChatState>({ messages: [], outbox: [], loading: true, error: null, hasOlder: false });
  const bondId = patient.data?.bond_id;
  const controller = useMemo(() => bondId === undefined ? null : createChatController(psychologistApi, bondId, setState), [bondId]);

  useFocusEffect(useCallback(() => {
    if (!controller) return;
    controller.start();
    return () => controller.stop();
  }, [controller]));

  const list = useRef<ConversationListHandle>(null);

  const readOnly = patient.data?.bond_status !== 'active';
  const statusId = lastOwnMessageId(state.messages);
  const composer = !patient.data ? undefined : readOnly
    ? <Text>Vínculo encerrado. O chat está disponível somente para leitura.</Text>
    : <MessageComposer tone="psychologist" value={body} onChangeText={setBody} onSend={() => {
      const draft = body;
      setBody('');
      // Quem envia quer ver o que enviou, mesmo estando lá em cima.
      list.current?.showLatest();
      void controller?.send(draft);
    }} />;
  const name = patient.data?.patient.name;
  const headerOptions = useMemo(() => ({ title: name }), [name]);
  // Na volta à tela as mensagens continuam aí: o esqueleto só entra quando não há nenhuma.
  const waiting = patient.loading && !patient.data || Boolean(patient.data) && state.loading && !state.messages.length;
  const placeholder = waiting ? <Skeleton variant="chat" />
    : patient.data && !state.error ? <EmptyState illustration="conversa" title="Nenhuma mensagem ainda" /> : null;
  const notices = patient.error || patient.data && state.error ? <>
    <ErrorNotice error={patient.error} retry={patient.reload} />
    {patient.data ? <ErrorNotice error={state.error} retry={() => { void controller?.reload(); }} /> : null}
  </> : undefined;
  // O nome do paciente vai no cabeçalho, que diz "Chat" enquanto carrega; repetir na página
  // quebrava o título em duas linhas.
  return <Screen footer={composer} edgeToEdge>
    {name ? <Stack.Screen options={headerOptions} /> : null}
    <ConversationList key={bondId ?? 0} ref={list} tone="psychologist" messages={patient.data ? state.messages : []}
      drafts={patient.data ? state.outbox : undefined} ready={state.messages.length > 0 || !state.loading && !state.error}
      hasOlder={state.hasOlder} loadOlder={() => controller?.older()} notices={notices} placeholder={placeholder}
      renderMessage={(message: Message, entering) => {
        // A hora vai no balão e o dia no separador; o "Lida" só na última minha.
        const status = message.id === statusId ? (message.read_at ? 'Lida' : 'Enviada') : null;
        const meta = [formatTime(message.sent_at), status].filter(Boolean).join(' · ');
        // Numa conversa a dois o lado e a cor já dizem quem falou; o nome fica só para o leitor de tela.
        return <MessageBubble tone="psychologist" mine={message.mine} body={message.body} meta={meta} selectable animate={entering}
          accessibilityLabel={`${message.mine ? 'Você' : patient.data?.patient.name}: ${message.body}. ${[formatDateTime(message.sent_at), status].filter(Boolean).join(' · ')}`} />;
      }}
      renderDraft={(draft) => <View style={styles.draft}>
        <Text>{draft.body}</Text>
        <Text color={draft.status === 'failed' ? 'error' : 'textSecondary'} accessibilityLiveRegion="polite">
          {draft.status === 'failed' ? `Não enviada. ${draft.error ?? ''}` : 'Enviando...'}
        </Text>
        {draft.status === 'failed' && !readOnly ? <Action variant="secondary" icon="arrow-clockwise" label="Reenviar mensagem" onPress={() => { void controller?.retry(draft.id); }} /> : null}
      </View>} />
  </Screen>;
}

const styles = StyleSheet.create({
  // Rascunho no formato do balão, mas em contorno: "Enviando..." e o erro reprovam o contraste sobre o rosa.
  draft: {
    alignSelf: 'flex-end', maxWidth: '85%', gap: Spacing.two, borderRadius: Radius.md,
    paddingHorizontal: Spacing.three, paddingVertical: Spacing.two,
    borderWidth: 1, borderColor: RoleColors.psychologist.accent, backgroundColor: Colors.background,
  },
});
