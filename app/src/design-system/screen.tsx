import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { HeaderShownContext } from 'expo-router/react-navigation';
// O expo-router não reexporta este contexto num caminho público; é o mesmo módulo que a barra de abas usa.
import { BottomTabBarHeightContext } from 'expo-router/build/react-navigation/bottom-tabs';

import type { ButtonTone } from './button';
import { Colors, MaxContentWidth, ScreenGradients, Spacing } from './tokens';

// Tom do fundo das telas de um lado. O layout do lado o declara uma vez; sem ele, o fundo é o
// neutro das telas anteriores ao login.
export const ScreenToneContext = createContext<ButtonTone>('neutral');

type ScreenProps = {
  children: ReactNode;
  // Telas com formulário rolam, para o teclado não cobrir o botão.
  scroll?: boolean;
  // Centraliza na vertical. Só para tela de conteúdo único e curto (carregando, aviso de
  // espera): em lista ou formulário a metade de cima fica vazia quando há pouco item.
  center?: boolean;
  // Arrastar para baixo recarrega a tela. Só vale com `scroll`.
  refreshing?: boolean;
  onRefresh?: () => void;
  // Fica fixo embaixo, fora da rolagem e acima do teclado, como o campo de mensagem da conversa.
  footer?: ReactNode;
  // Fica fixo no topo, fora da rolagem, como o aviso das telas de medicação.
  header?: ReactNode;
  // O filho ocupa a tela toda e cuida do próprio recuo e da própria rolagem, como a conversa. Só
  // vale sem `scroll`.
  edgeToEdge?: boolean;
  // Troca o tom do fundo dado pelo layout. Os consentimentos são neutros dentro do lado.
  tone?: ButtonTone;
  onScrollOffset?: (offset: number) => void;
  scrollExtraSpace?: number;
};

// Base de toda tela: fundo quase branco (a identidade pede fundo majoritariamente branco), num
// degradê vertical suave até um tom claro do lado; área segura do aparelho; e conteúdo a partir
// do topo, centrado na horizontal com largura máxima em tela grande.
export function Screen({
  children,
  scroll = false,
  center = false,
  refreshing = false,
  onRefresh,
  footer,
  header,
  edgeToEdge = false,
  tone,
  onScrollOffset,
  scrollExtraSpace = 0,
}: ScreenProps) {
  const { height } = useWindowDimensions();
  const contextTone = useContext(ScreenToneContext);
  const gradient = ScreenGradients[tone ?? contextTone];
  // O cabeçalho já desconta a barra de status e a barra de abas já desconta a borda de baixo.
  // Aplicar a área segura de novo deixa uma faixa branca que corta o conteúdo rolado.
  const headerShown = useContext(HeaderShownContext);
  const tabBarHeight = useContext(BottomTabBarHeightContext);
  const edges: Edge[] = ['left', 'right'];
  if (!headerShown) edges.push('top');
  if (!tabBarHeight) edges.push('bottom');
  // A barra de abas flutua por cima da tela: o fim do conteúdo rolado precisa passar dela. Com
  // rodapé, quem sobe é a moldura inteira, e o campo de mensagem fica logo acima da barra.
  const aboveTabBar = tabBarHeight ? { paddingBottom: tabBarHeight + (footer ? 0 : Spacing.four) } : null;
  const containerStyle = [styles.container, center && styles.center, edgeToEdge && styles.edgeToEdge, !footer && aboveTabBar,
    scrollExtraSpace > 0 && { minHeight: height + scrollExtraSpace }];
  const frameRef = useRef<View>(null);
  const [frameTop, setFrameTop] = useState(0);

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={containerStyle}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      onScroll={onScrollOffset ? (event) => onScrollOffset(event.nativeEvent.contentOffset.y) : undefined}
      scrollEventThrottle={16}
      // Com rodapé, quem desvia do teclado é o KeyboardAvoidingView; ajustar aqui também dobraria o recuo.
      automaticallyAdjustKeyboardInsets={!footer}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}>
      <View style={[styles.content, !center && styles.contentFill]}>{children}</View>
    </ScrollView>
  ) : (
    <View style={[containerStyle, styles.fill]}>
      <View style={[styles.content, !center && styles.contentFill, edgeToEdge && styles.edgeContent]}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView style={styles.root} edges={edges}>
      <LinearGradient colors={gradient.colors} locations={gradient.locations} style={StyleSheet.absoluteFill} />
      {header ? <View style={styles.header}><View style={styles.content}>{header}</View></View> : null}
      <View style={styles.fill}>{footer ? (
        // O KeyboardAvoidingView compara a própria posição, relativa ao pai, com o topo do teclado,
        // que vem em coordenada da janela. Sem somar onde a tela começa, numa tela empilhada o
        // teclado cobre do rodapé a altura do cabeçalho. Numa aba a tela já termina acima da barra.
        <View ref={frameRef} style={[styles.fill, aboveTabBar]}
          onLayout={() => frameRef.current?.measureInWindow((_x, y) => setFrameTop(y))}>
          <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={frameTop} style={styles.fill}>
            {body}
            <View style={styles.footer}>
              <View style={styles.content}>{footer}</View>
            </View>
          </KeyboardAvoidingView>
        </View>
      ) : body}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  fill: {
    flex: 1,
  },
  // `flexGrow` faz o conteúdo da rolagem ocupar a altura toda, que é o que permite o `center`
  // funcionar também com `scroll`.
  container: {
    flexGrow: 1,
    padding: Spacing.page,
  },
  center: {
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  contentFill: { flexGrow: 1 },
  edgeToEdge: { padding: 0 },
  // `flex` e não `flexGrow`: a altura vem da tela, senão a lista cresce com o conteúdo e não rola.
  edgeContent: { flex: 1, maxWidth: '100%' },
  header: {
    paddingHorizontal: Spacing.page,
    paddingTop: Spacing.three,
  },
  // Sem faixa nem borda: o rodapé fica sobre o fundo da tela, como no protótipo. A rolagem
  // termina acima dele, então nada passa por baixo.
  footer: {
    paddingHorizontal: Spacing.page,
    paddingVertical: Spacing.three,
  },
});
