import { useState, type ReactNode } from 'react';

import { Button } from './button';
import { PAGE_SIZE, pageOf } from './pagination';

type Side = 'patient' | 'psychologist';

// O botão das listas longas. Some quando não falta nada.
export function ShowMore({ tone, hidden, onPress, disabled }: { tone: Side; hidden: number; onPress: () => void; disabled?: boolean }) {
  return hidden > 0
    ? <Button tone={tone} variant="secondary" icon="plus" label={`Mostrar mais (${hidden})`} disabled={disabled} onPress={onPress} />
    : null;
}

// Lista já carregada que mostra 20 de cada vez. Contadores e ações de quem chama continuam valendo
// para a lista inteira. A `key` decide quando a contagem volta ao começo, como na troca de aba.
export function PagedList<T>({ tone, items, renderItem }: { tone: Side; items: readonly T[]; renderItem: (item: T) => ReactNode }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { visible, hidden } = pageOf(items, limit);
  return <>
    {visible.map((item) => renderItem(item))}
    <ShowMore tone={tone} hidden={hidden} onPress={() => setLimit(limit + PAGE_SIZE)} />
  </>;
}
