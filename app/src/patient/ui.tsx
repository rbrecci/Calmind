import { useState, type ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { Appear, Button, Colors, confirmationVariants, MaxContentWidth, Radius, Screen, Skeleton, Spacing, Text, type ConfirmationKind, type SkeletonVariant } from '@/design-system';

// Tela empilhada já mostra o título no cabeçalho: repetir aqui seria dizer a mesma coisa duas vezes.
export function PatientPage({ title, children, onRefresh, header, footer, onScrollOffset, scrollExtraSpace }: {
  title?: string; children: ReactNode; onRefresh?: () => Promise<void>; header?: ReactNode; footer?: ReactNode;
  onScrollOffset?: (offset: number) => void; scrollExtraSpace?: number;
}) {
  // O indicador acompanha só o gesto: o recarregamento de quando a aba ganha foco já aparece no
  // indicador de rolagem, sem inserir aviso de texto no conteúdo.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = onRefresh ? () => {
    setRefreshing(true);
    void onRefresh().finally(() => setRefreshing(false));
  } : undefined;
  return <Screen scroll refreshing={refreshing} onRefresh={refresh} header={header} footer={footer}
    onScrollOffset={onScrollOffset} scrollExtraSpace={scrollExtraSpace}>
    {title ? <Text variant="h4">{title}</Text> : null}
    {children}
  </Screen>;
}

export function Card({ children }: { children: ReactNode }) {
  return <Appear style={styles.card}>{children}</Appear>;
}

// `initial`: ainda não há nada da tela para mostrar, e o carregando ocupa o lugar do conteúdo.
// No recarregamento o conteúdo antigo continua na tela, e o aviso fica em texto para não empurrá-lo.
export function Feedback({ loading, error, retry, initial = false, skeleton = 'list' }: {
  loading: boolean; error: string | null; retry: () => void; initial?: boolean; skeleton?: SkeletonVariant;
}) {
  return <>
    {loading && initial ? <Skeleton variant={skeleton} /> : null}
    {error ? <><Text color="error" accessibilityRole="alert">{error}</Text>
      <Button tone="patient" variant="secondary" icon="arrow-clockwise" label="Tentar de novo" onPress={retry} disabled={loading} /></> : null}
  </>;
}

export function Confirmation({ message, confirm, cancel, busy = false, kind }: {
  message: string; confirm: () => void; cancel: () => void; busy?: boolean; kind?: ConfirmationKind;
}) {
  const variants = confirmationVariants(kind);
  return <Card>
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite">{message}</Text>
    <Button tone="patient" variant={variants.confirm} icon="check" label={busy ? 'Aguarde...' : 'Confirmar'} disabled={busy} onPress={confirm} />
    <Button tone="patient" variant={variants.cancel} icon="x" label="Cancelar" disabled={busy} onPress={cancel} />
  </Card>;
}

// Confirmação em pop-up, para o pedido aparecer onde se olha e não longe do botão tocado numa
// lista longa. O voltar do Android desiste, menos enquanto o pedido está indo.
export function ConfirmationDialog({ title, message, error, confirm, cancel, busy = false, kind }: {
  title: string; message: string; error?: string | null; confirm: () => void; cancel: () => void;
  busy?: boolean; kind?: ConfirmationKind;
}) {
  const variants = confirmationVariants(kind);
  return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="fade"
    onRequestClose={() => { if (!busy) cancel(); }}>
    <View style={styles.backdrop}>
      <View style={styles.dialog} accessibilityViewIsModal>
        <Text variant="h4" accessibilityRole="header">{title}</Text>
        <Text>{message}</Text>
        {error ? <Text color="error" accessibilityRole="alert">{error}</Text> : null}
        <Button tone="patient" variant={variants.confirm} icon="check" label={busy ? 'Aguarde...' : 'Confirmar'} disabled={busy} onPress={confirm} />
        <Button tone="patient" variant={variants.cancel} icon="x" label="Cancelar" disabled={busy} onPress={cancel} />
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, gap: Spacing.two, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md },
  // O Dark da identidade a 60%, para a tela de trás recuar.
  backdrop: { flex: 1, justifyContent: 'center', padding: Spacing.four, backgroundColor: `${Colors.text}99` },
  dialog: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', padding: Spacing.four, backgroundColor: Colors.background, borderRadius: Radius.md, gap: Spacing.three },
});
