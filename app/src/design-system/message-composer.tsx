import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ErrorBanner } from './error-banner';
import { Icon, type IconName } from './icon';
import { Text } from './text';
import { Colors, FieldColors, Radius, RoleColors, Spacing } from './tokens';
import { Typography } from './typography';

const SEND: IconName = 'arrow-right';

// Altura do campo de uma linha e lado do botão quadrado, como no protótipo; passa dos 44 (RNF-35).
const ROW_HEIGHT = 56;

export type MessageComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  tone: 'patient' | 'psychologist';
  sending?: boolean;
  maxLength?: number;
  // O anexo já escolhido, para conferir antes de enviar. Com ele, o envio dispensa texto.
  attachment?: ReactNode;
  onDiscardAttachment?: () => void;
  onAttach?: () => void;
  onRecord?: () => void;
  // Enquanto grava, o rodapé vira o gravador.
  recording?: { elapsed: string; limit: string; onStop: () => void; onDiscard: () => void; onSend: () => void } | null;
  preparing?: boolean;
  error?: string | null;
};

// Rodapé da conversa: anexo, campo branco e botão quadrado na cor do lado, na mesma linha. Com o
// campo vazio o botão grava áudio; com texto ou anexo, envia.
// Sem rótulo visível, o nome estável para o leitor de tela vem do accessibilityLabel (RNF-35).
export function MessageComposer({
  value, onChangeText, onSend, tone, sending = false, maxLength = 2000,
  attachment, onDiscardAttachment, onAttach, onRecord, recording, preparing = false, error,
}: MessageComposerProps) {
  const empty = !value.trim() && !attachment;
  const record = empty && Boolean(onRecord);
  const working = sending || preparing;

  if (recording) {
    return <View style={styles.row}>
      <SquareButton tone={tone} icon="trash" label="Descartar gravação" onPress={recording.onDiscard} />
      <View style={styles.timer} accessible accessibilityLabel={`Gravando áudio, ${recording.elapsed} de ${recording.limit}`}>
        <Text>Gravando {recording.elapsed}</Text>
        <Text variant="small" color="textSecondary">máximo {recording.limit}</Text>
      </View>
      <SquareButton tone={tone} icon="stop" label="Parar gravação" onPress={recording.onStop} />
      <SquareButton tone={tone} icon={SEND} label="Enviar áudio" onPress={recording.onSend} filled />
    </View>;
  }

  return (
    <View style={styles.column}>
      {error ? <ErrorBanner message={error} /> : null}
      {preparing ? <Text variant="small" accessibilityLiveRegion="polite">Preparando o anexo...</Text> : null}
      {sending && attachment ? <Text variant="small" accessibilityLiveRegion="polite">Enviando...</Text> : null}
      {attachment ? <View style={styles.preview}>
        <View style={styles.previewContent}>{attachment}</View>
        <SquareButton tone={tone} icon="x" label="Descartar anexo" disabled={sending} onPress={() => onDiscardAttachment?.()} />
      </View> : null}
      <View style={styles.row}>
        {onAttach ? <SquareButton tone={tone} icon="paperclip" label="Anexar foto ou documento" disabled={working} onPress={onAttach} /> : null}
        <TextInput
          accessibilityLabel="Texto da mensagem"
          placeholder="Escreva uma mensagem"
          placeholderTextColor={FieldColors.placeholder}
          value={value}
          onChangeText={onChangeText}
          maxLength={maxLength}
          editable={!sending}
          multiline
          // Na web o campo vira textarea de duas linhas e fica mais alto que o botão. No celular
          // fica sem valor, para o campo crescer com o texto.
          numberOfLines={Platform.OS === 'web' ? 1 : undefined}
          style={styles.input}
        />
        {record
          ? <SquareButton tone={tone} icon="microphone" label="Gravar áudio" disabled={working} onPress={() => onRecord?.()} filled />
          : <SquareButton tone={tone} icon={SEND} label="Enviar" disabled={working || empty} busy={sending} onPress={onSend} filled />}
      </View>
    </View>
  );
}

// A seta é Dark sobre a cor do lado, como todo texto sobre cor (5.4). Enviando, o estado vai para
// o leitor de tela pelo `busy`, já que o botão não tem texto.
function SquareButton({ tone, icon, label, onPress, disabled = false, busy = false, filled = false }: {
  tone: 'patient' | 'psychologist'; icon: IconName; label: string; onPress: () => void;
  disabled?: boolean; busy?: boolean; filled?: boolean;
}) {
  const background = disabled ? Colors.disabled : filled ? RoleColors[tone].accent : FieldColors.background;
  const color = disabled ? Colors.onDisabled : filled ? RoleColors[tone].onAccent : Colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.square, !filled && styles.outline, { backgroundColor: background, opacity: pressed ? 0.8 : 1 }]}>
      {busy ? <ActivityIndicator color={color} /> : <Icon name={icon} color={color} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: { gap: Spacing.two },
  // O botão desce junto com a última linha quando o campo cresce.
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  preview: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  previewContent: { flex: 1, alignItems: 'flex-start' },
  timer: { flex: 1, minHeight: ROW_HEIGHT, justifyContent: 'center', paddingHorizontal: Spacing.two },
  input: {
    ...Typography.body,
    flex: 1,
    minHeight: ROW_HEIGHT,
    // Cinco linhas; acima disso o campo rola, para o rodapé não engolir a conversa.
    maxHeight: Typography.body.lineHeight * 5 + Spacing.three * 2,
    borderWidth: 1,
    borderColor: FieldColors.border,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    backgroundColor: FieldColors.background,
    color: Colors.text,
  },
  square: {
    width: ROW_HEIGHT,
    height: ROW_HEIGHT,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: { borderWidth: 1, borderColor: FieldColors.border },
});
