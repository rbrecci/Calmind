import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Text } from './text';
import { Colors, MinTouchTarget, Radius, RoleColors, Spacing } from './tokens';

type Tone = 'patient' | 'psychologist';

const THUMB = { width: 220, height: 165 };

// Os anexos ficam sobre um cartão branco: texto de erro e botão de contorno reprovam sobre a cor
// do lado, e assim são iguais nos dois balões, no rascunho e no campo de mensagem.
function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function Failure({ tone, message, onRetry }: { tone: Tone; message: string; onRetry: () => void }) {
  return <>
    <Text variant="small" color="error" accessibilityRole="alert">{message}</Text>
    <Button tone={tone} variant="secondary" icon="arrow-clockwise" label="Tentar de novo" onPress={onRetry} />
  </>;
}

function Row({ icon, text }: { icon: IconName; text: string }) {
  return <View style={styles.row}>
    <Icon name={icon} />
    <Text variant="small" style={styles.grow}>{text}</Text>
  </View>;
}

// Miniatura que abre a imagem inteira ao toque. Sem `uri` e sem falha, ainda está baixando.
export function ImageAttachment({ tone, uri, failed = false, onRetry, onError, label = 'Imagem anexada' }: {
  tone: Tone; uri: string | null; failed?: boolean; onRetry: () => void; onError: () => void; label?: string;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  if (failed) return <Card><Failure tone={tone} message="Não foi possível carregar a imagem." onRetry={onRetry} /></Card>;
  if (!uri) {
    return <View style={[styles.thumb, styles.waiting]} accessible accessibilityLabel="Carregando imagem">
      <ActivityIndicator color={RoleColors[tone].shade} />
    </View>;
  }
  // Só em memória: o disco do expo-image ficaria fora da limpeza do logout.
  return <>
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={`${label}. Abrir em tela cheia`} onPress={() => setOpen(true)}>
      <Image source={{ uri }} style={styles.thumb} contentFit="cover" cachePolicy="memory" onError={onError} />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={[styles.viewer, { paddingTop: insets.top, paddingBottom: insets.bottom }]} accessibilityViewIsModal>
        <Image source={{ uri }} style={styles.full} contentFit="contain" cachePolicy="memory" accessibilityLabel={label} />
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar imagem" onPress={() => setOpen(false)}
          style={[styles.close, { top: insets.top + Spacing.three }]}>
          <Icon name="x" />
        </Pressable>
      </View>
    </Modal>
  </>;
}

export function AudioAttachment({ tone, playing, loading = false, failed = false, detail, onToggle }: {
  tone: Tone; playing: boolean; loading?: boolean; failed?: boolean; detail: string; onToggle: () => void;
}) {
  if (failed) return <Card><Failure tone={tone} message="Não foi possível tocar o áudio." onRetry={onToggle} /></Card>;
  return <Card>
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pausar áudio' : 'Tocar áudio'}
        accessibilityState={{ busy: loading, disabled: loading }} disabled={loading} onPress={onToggle}
        style={[styles.play, { backgroundColor: RoleColors[tone].accent }]}>
        {loading ? <ActivityIndicator color={RoleColors[tone].onAccent} />
          : <Icon name={playing ? 'pause' : 'play'} color={RoleColors[tone].onAccent} />}
      </Pressable>
      <Text variant="small" style={styles.grow}>{detail}</Text>
    </View>
  </Card>;
}

// Sem `onOpen`, é só a conferência do que vai ser enviado.
export function DocumentAttachment({ tone, detail, loading = false, failed = false, onOpen }: {
  tone: Tone; detail: string; loading?: boolean; failed?: boolean; onOpen?: () => void;
}) {
  return <Card>
    <Row icon="file-pdf" text={detail} />
    {onOpen && failed ? <Failure tone={tone} message="Não foi possível abrir o documento." onRetry={onOpen} />
      : onOpen ? <Button tone={tone} variant="secondary" label={loading ? 'Abrindo...' : 'Abrir'}
        accessibilityLabel={loading ? 'Abrindo documento' : `Abrir ${detail}`} disabled={loading} onPress={onOpen} /> : null}
  </Card>;
}

// Linha curta para o que não dá para mostrar por inteiro.
export function AttachmentNote({ icon, text }: { icon: IconName; text: string }) {
  return <Card><Row icon={icon} text={text} /></Card>;
}

const styles = StyleSheet.create({
  card: {
    minWidth: 220, gap: Spacing.two, padding: Spacing.two, marginVertical: Spacing.one,
    borderRadius: Radius.control, backgroundColor: Colors.background,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  grow: { flexShrink: 1 },
  play: { width: MinTouchTarget, height: MinTouchTarget, borderRadius: Radius.control, alignItems: 'center', justifyContent: 'center' },
  thumb: { ...THUMB, maxWidth: '100%', marginVertical: Spacing.one, borderRadius: Radius.control, backgroundColor: Colors.surface },
  waiting: { alignItems: 'center', justifyContent: 'center' },
  viewer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.92)' },
  full: { flex: 1 },
  close: {
    position: 'absolute', right: Spacing.three, width: MinTouchTarget, height: MinTouchTarget,
    borderRadius: Radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background,
  },
});
