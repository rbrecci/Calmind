import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Appear } from './appear';
import { Text } from './text';
import { Colors, Radius, RoleColors, Spacing } from './tokens';

// Separador centralizado de um dia da conversa ("Segunda, 17/11").
export function MessageDay({ label }: { label: string }) {
  return <Text variant="small" color="textSecondary" accessibilityRole="header" style={styles.day}>{label}</Text>;
}

export type MessageBubbleProps = {
  // null em mensagem que é só anexo.
  body: string | null;
  // Hora curta ("15:00") e, só na última minha, o estado: "15:00 · Lida".
  meta: string;
  mine: boolean;
  tone: 'patient' | 'psychologist';
  // O nome lido pelo leitor de tela: quem falou, o texto, a data completa e o estado.
  accessibilityLabel: string;
  selectable?: boolean;
  // Só a mensagem que acabou de chegar entra animada.
  animate?: boolean;
  // Conteúdo do balão acima do texto, como um anexo.
  children?: ReactNode;
};

// Balão de mensagem. A minha fica à direita na cor do lado; a outra, à esquerda no cinza. A hora
// vai pequena no canto do balão: em Dark na minha, porque o cinza de apoio reprova sobre o rosa
// (2,7:1), e em cinza na outra, onde passa.
export function MessageBubble({ body, meta, mine, tone, accessibilityLabel, selectable, animate = false, children }: MessageBubbleProps) {
  // Com anexo, o balão não pode ser um elemento só para o leitor de tela, senão os botões de
  // tocar e abrir ficam inalcançáveis: o rótulo passa para o texto e a hora.
  const attached = Boolean(children);
  const box = {
    accessible: !attached,
    accessibilityLabel: attached ? undefined : accessibilityLabel,
    style: [styles.bubble, mine ? { alignSelf: 'flex-end' as const, backgroundColor: RoleColors[tone].accent } : styles.theirs],
  };
  const text = <>
    {body ? <Text selectable={selectable}>{body}</Text> : null}
    <Text variant="small" color={mine ? 'text' : 'textSecondary'} style={styles.meta}>{meta}</Text>
  </>;
  const content = attached ? <>
    {children}
    <View accessible accessibilityLabel={accessibilityLabel}>{text}</View>
  </> : text;
  return animate ? <Appear rise {...box}>{content}</Appear> : <View {...box}>{content}</View>;
}

const styles = StyleSheet.create({
  day: {
    textAlign: 'center',
    paddingVertical: Spacing.one,
  },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.one,
    borderRadius: Radius.md,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
  },
  meta: {
    alignSelf: 'flex-end',
  },
});
