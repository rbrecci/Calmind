import { notificationIcon } from '@/navigation/notification-icon';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { psychologistApi } from '@/api/psychologist';
import type { Notification } from '@/api/psychologist/types';
import { EmptyState, formatDateTime, ListItem, PAGE_SIZE, ShowMore, Skeleton } from '@/design-system';
import { notificationText } from '@/psychologist/domain';
import { loadUnreadNotifications, openNotification } from '@/psychologist/notification-target';
import { Action, ErrorNotice, Page, useResource } from '@/psychologist/ui';

export default function Notifications() {
  const router = useRouter();
  // Quantas a tela mostra; o servidor só manda essas.
  const limit = useRef(PAGE_SIZE);
  const list = useResource(() => loadUnreadNotifications(psychologistApi, limit.current));
  // Ao voltar da conversa ou das solicitações, a lista recarrega para mostrar o que foi lido.
  const revalidate = list.revalidate;
  useFocusEffect(useCallback(() => { void revalidate(); }, [revalidate]));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function open(item: Notification) {
    setBusy(true); setError(null);
    try {
      // Recarrega mesmo com erro no destino: a notificação já foi lida e precisa sair da lista.
      const target = await openNotification(item, psychologistApi).finally(() => list.reload());
      if (target?.kind === 'requests') router.push('/(psychologist)/requests');
      if (target?.kind === 'chat') router.push(`/(psychologist)/patients/${target.patientId}/chat`);
      if (target?.kind === 'medication') router.push(`/(psychologist)/patients/${target.patientId}/medications`);
    } catch (cause) { setError(cause); } finally { setBusy(false); }
  }
  async function readAll() {
    setBusy(true); setError(null);
    try { await psychologistApi.readAllNotifications(); await list.reload(); }
    catch (cause) { setError(cause); } finally { setBusy(false); }
  }
  function showMore() {
    limit.current += PAGE_SIZE;
    void list.reload();
  }
  return <Page>
    {list.data?.items.some((item) => !item.read_at) ? <Action variant="secondary" icon="checks" label="Marcar todas como lidas" loading={busy} onPress={() => { void readAll(); }} /> : null}
    {list.loading && !list.data ? <Skeleton /> : null}
    <ErrorNotice error={list.error} retry={list.reload} /><ErrorNotice error={error} />
    {list.data?.items.length === 0 ? <EmptyState illustration="notificacoes" title="Nenhuma notificação nova" /> : null}
    {list.data?.items.map((item) => {
      const title = notificationText(item.type, item.actor_name);
      const date = formatDateTime(item.created_at);
      return <ListItem key={item.id} tone="psychologist" icon={notificationIcon(item.type)} title={title} description={date} unread={!item.read_at}
        accessibilityLabel={[title, item.read_at ? null : 'não lida', date].filter(Boolean).join(', ')}
        disabled={busy} onPress={() => { void open(item); }} />;
    })}
    {list.data ? <ShowMore tone="psychologist" hidden={list.data.total - list.data.items.length} disabled={busy || list.loading} onPress={showMore} /> : null}
  </Page>;
}
