import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { AccessibilityInfo, ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from './button';
import { MessageDay } from './conversation';
import { buildConversationItems, canLoadOlder, createArrivalTracker, type OlderStatus } from './conversation-items';
import { Text } from './text';
import { MaxContentWidth, RoleColors, Spacing } from './tokens';

// Até esta distância do fim a lista acompanha o que chega; acima dela, a leitura não se move.
const FOLLOW_DISTANCE = 60;

export type ConversationListHandle = { showLatest: () => void };

export type ConversationListProps<M, D> = {
  ref?: Ref<ConversationListHandle>;
  tone: 'patient' | 'psychologist';
  // Em ordem crescente, como a conversa as guarda.
  messages: readonly M[];
  drafts?: readonly D[];
  // O histórico já respondeu: o que chegar depois disto é novidade e entra animado.
  ready: boolean;
  hasOlder: boolean;
  loadOlder: () => Promise<unknown> | undefined;
  renderMessage: (message: M, entering: boolean) => ReactNode;
  renderDraft?: (draft: D) => ReactNode;
  // Texto falado pelo leitor de tela quando a mensagem chega.
  announceArrival?: (message: M) => string;
  // Fica acima da conversa, fora da rolagem dela: avisos, erros e outras conversas.
  notices?: ReactNode;
  // Ocupa o lugar da conversa enquanto não há mensagem: esqueleto ou estado vazio.
  placeholder?: ReactNode;
};

const NO_DRAFTS: never[] = [];

// Conversa em lista invertida: abre já na mensagem mais recente, e as anteriores carregam sozinhas
// ao rolar para cima. Quem usa passa uma `key` por conversa.
export function ConversationList<M extends { id: number; sent_at: string }, D extends { id: number }>({
  ref, tone, messages, drafts = NO_DRAFTS, ready, hasOlder, loadOlder, renderMessage, renderDraft, announceArrival,
  notices, placeholder,
}: ConversationListProps<M, D>) {
  const list = useRef<FlatList>(null);
  const [tracker] = useState(createArrivalTracker);
  if (ready) tracker.observe(messages.map((message) => message.id));
  const [older, setOlder] = useState<OlderStatus>('idle');
  // O estado só chega no próximo render; o ref segura o segundo aviso que vier antes dele.
  const status = useRef<OlderStatus>('idle');

  useImperativeHandle(ref, () => ({ showLatest: () => list.current?.scrollToOffset({ offset: 0, animated: false }) }), []);

  function settle(next: OlderStatus) {
    status.current = next;
    setOlder(next);
  }
  async function fetchOlder(trigger: 'scroll' | 'retry') {
    if (!canLoadOlder(hasOlder, status.current, trigger)) return;
    settle('loading');
    // Sem `finally`: com ele o React Compiler deixa o componente de fora.
    try { await loadOlder(); settle('idle'); } catch { settle('failed'); }
  }

  const items = buildConversationItems(messages, drafts);

  if (!items.length) {
    return <ScrollView style={styles.fill} contentContainerStyle={styles.placeholder} keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {notices}
      {placeholder}
    </ScrollView>;
  }

  // O "topo" da lista invertida é o rodapé dela.
  const olderNotice = older === 'loading'
    ? <ActivityIndicator accessible accessibilityLabel="Carregando mensagens anteriores" color={RoleColors[tone].shade} style={styles.older} />
    : older === 'failed' ? <View style={styles.older}>
      <Text color="error" accessibilityRole="alert">Não foi possível carregar as mensagens anteriores.</Text>
      <Button tone={tone} variant="secondary" icon="arrow-clockwise" label="Tentar de novo" onPress={() => { void fetchOlder('retry'); }} />
    </View> : null;

  return <View style={styles.fill}>
    {notices ? <ScrollView style={styles.notices} contentContainerStyle={styles.noticesContent} keyboardShouldPersistTaps="handled">
      {notices}
    </ScrollView> : null}
    <FlatList
      ref={list}
      inverted
      data={items}
      keyExtractor={(item) => item.key}
      style={styles.fill}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      initialNumToRender={15}
      maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: FOLLOW_DISTANCE }}
      onEndReached={() => { void fetchOlder('scroll'); }}
      onEndReachedThreshold={1}
      ListFooterComponent={olderNotice}
      renderItem={({ item }) => <View style={[styles.item, item.type === 'day' && styles.day]}>
        {item.type === 'day' ? <MessageDay label={item.label} />
          : item.type === 'draft' ? renderDraft?.(item.draft)
            : <Arrival id={item.message.id} tracker={tracker} announcement={announceArrival?.(item.message)}
              render={(entering) => renderMessage(item.message, entering)} />}
      </View>}
    />
  </View>;
}

// Decide uma vez, na montagem, se o balão é uma chegada.
function Arrival({ id, tracker, announcement, render }: {
  id: number;
  tracker: ReturnType<typeof createArrivalTracker>;
  announcement: string | undefined;
  render: (entering: boolean) => ReactNode;
}) {
  const [arrival] = useState(() => (tracker.isNew(id) ? { announcement } : null));
  useEffect(() => {
    if (!arrival) return;
    tracker.shown(id);
    if (arrival.announcement) AccessibilityInfo.announceForAccessibility(arrival.announcement);
  }, [arrival, tracker, id]);
  return render(arrival !== null);
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Muitas conversas antigas não podem tomar o lugar da atual.
  notices: { flexGrow: 0, maxHeight: '40%' },
  noticesContent: {
    width: '100%', maxWidth: MaxContentWidth + Spacing.page * 2, alignSelf: 'center',
    paddingHorizontal: Spacing.page, paddingTop: Spacing.three, paddingBottom: Spacing.two, gap: Spacing.three,
  },
  placeholder: {
    flexGrow: 1, width: '100%', maxWidth: MaxContentWidth + Spacing.page * 2, alignSelf: 'center',
    padding: Spacing.page, gap: Spacing.three,
  },
  list: {
    width: '100%', maxWidth: MaxContentWidth + Spacing.page * 2, alignSelf: 'center',
    paddingHorizontal: Spacing.page, paddingVertical: Spacing.two,
  },
  // O respiro vai em cada item e não no `gap`, que a lista virtualizada não conta nos espaçadores.
  item: { paddingTop: Spacing.two },
  day: { paddingTop: Spacing.three },
  older: { paddingVertical: Spacing.two, gap: Spacing.two },
});
