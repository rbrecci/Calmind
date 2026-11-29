import { LinearGradient } from 'expo-linear-gradient';
import { useContext, useState, type ReactNode } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { BottomTabBarHeightContext } from 'expo-router/build/react-navigation/bottom-tabs';
import Reanimated, { useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { compactBarFrame, compactOffset, headerProgress } from './header-transition';
import { Colors, MaxContentWidth, Radius, ScreenGradients, Spacing } from './tokens';

type Props = {
  expandedHeader: ReactNode;
  compactHeader: ReactNode;
  children: ReactNode;
  onRefresh: () => Promise<void>;
  tone?: 'patient' | 'psychologist';
  loading?: boolean;
};

// O topo rola inteiro por trás da barra transparente nos cantos. A barra desce junto com o dedo,
// calculada na thread de UI: nada muda de tamanho durante a rolagem, e o encaixe é do próprio
// sistema de rolagem.
export function ScrollingHeaderScreen({ expandedHeader, compactHeader, children, onRefresh, tone = 'patient', loading = false }: Props) {
  const [expandedHeight, setExpandedHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(80);
  const [viewportHeight, setViewportHeight] = useState(0);
  // Só muda o toque e o leitor de tela, nunca o desenho.
  const [barShown, setBarShown] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;
  const reduced = useReducedMotion();
  const scrollY = useSharedValue(0);
  const rest = compactOffset(expandedHeight, headerHeight, Radius.lg);

  const onScroll = useAnimatedScrollHandler((event) => { scrollY.set(event.contentOffset.y); });
  useAnimatedReaction(
    () => headerProgress(scrollY.get(), rest, headerHeight) >= 0.5,
    (shown, previous) => { if (shown !== previous) scheduleOnRN(setBarShown, shown); },
  );
  const barStyle = useAnimatedStyle(() => {
    const frame = compactBarFrame(headerProgress(scrollY.get(), rest, headerHeight), headerHeight, reduced);
    return { opacity: frame.opacity, transform: [{ translateY: frame.translateY }] };
  });
  // O destaque esmaece enquanto a barra chega: atrás dos cantos dela fica o fundo da tela.
  const expandedStyle = useAnimatedStyle(() => ({ opacity: 1 - headerProgress(scrollY.get(), rest, headerHeight) }));

  const refresh = () => {
    setRefreshing(true);
    void onRefresh().finally(() => setRefreshing(false));
  };

  return <View style={styles.root} onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}>
    <LinearGradient colors={ScreenGradients[tone].colors} locations={ScreenGradients[tone].locations} style={StyleSheet.absoluteFill} />
    <Reanimated.ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} scrollEventThrottle={16}
      contentContainerStyle={styles.content} onScroll={onScroll}
      // O encaixe é movimento que a pessoa não pediu: com "reduzir movimento", a rolagem é livre.
      snapToOffsets={!reduced && rest > 0 ? [rest] : undefined}
      // Depois do destaque a rolagem não fica presa.
      snapToEnd={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <View>
        <Reanimated.View style={expandedStyle} onLayout={(event) => setExpandedHeight(event.nativeEvent.layout.height)}>{expandedHeader}</Reanimated.View>
        <View style={[styles.surface, { minHeight: loading ? Math.max(0, viewportHeight - expandedHeight + Radius.lg) : viewportHeight + Radius.lg, paddingBottom: tabBarHeight + Spacing.four }]}>
          <LinearGradient colors={ScreenGradients[tone].colors} locations={ScreenGradients[tone].locations}
            style={[StyleSheet.absoluteFill, { top: -expandedHeight + Radius.lg }]} />
          <View style={styles.body}>{children}</View>
        </View>
      </View>
    </Reanimated.ScrollView>
    {/* A barra fica sempre montada e medida, só deslocada para fora da tela, e desce por
        translação. Animar a altura a partir de zero não funcionava na build de release. Vem depois
        da rolagem para desenhar por cima dela. */}
    <Reanimated.View style={[styles.header, { pointerEvents: barShown ? 'auto' : 'none' }, barStyle]}
      accessibilityElementsHidden={!barShown} importantForAccessibility={barShown ? 'auto' : 'no-hide-descendants'}>
      <View onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>{compactHeader}</View>
    </Reanimated.View>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  header: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1, backgroundColor: 'transparent' },
  content: { flexGrow: 1 },
  // A curva e o conteúdo compartilham um único degradê, sem uma tampa branca.
  surface: { marginTop: -Radius.lg, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.background },
  body: { flexGrow: 1, width: '100%', maxWidth: MaxContentWidth + Spacing.page * 2, alignSelf: 'center', padding: Spacing.page, gap: Spacing.three },
});
