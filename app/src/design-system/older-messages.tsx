import { useState } from 'react';
import { View } from 'react-native';

import { Button } from './button';
import { followsEnd } from './pagination';
import { Text } from './text';
import { Spacing } from './tokens';

// Estado do "Carregar mensagens anteriores". `follows` vai no `stickToEnd` da tela: enquanto as
// antigas entram, a rolagem não salta para o fim.
export function useOlderMessages(load: () => Promise<unknown> | undefined, tail: string) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [heldAt, setHeldAt] = useState<string | null>(null);
  async function press() {
    setBusy(true); setFailed(false); setHeldAt(tail);
    // Sem `finally`: com ele o React Compiler deixa o hook de fora.
    try { await load(); } catch { setFailed(true); }
    setBusy(false);
  }
  return { busy, failed, press: () => { void press(); }, follows: followsEnd(busy, heldAt, tail) };
}

export function OlderMessages({ tone, busy, failed, onPress }: {
  tone: 'patient' | 'psychologist'; busy: boolean; failed: boolean; onPress: () => void;
}) {
  return <View style={{ gap: Spacing.two }}>
    {failed ? <Text color="error" accessibilityRole="alert">Não foi possível carregar as mensagens anteriores.</Text> : null}
    <Button tone={tone} variant="secondary" icon="clock" label={busy ? 'Carregando...' : 'Carregar mensagens anteriores'}
      disabled={busy} onPress={onPress} />
  </View>;
}
