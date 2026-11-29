// Contas de lista longa, sem tela: quantos itens entram e quando a conversa segue o fim.

export const PAGE_SIZE = 20;

export function pageOf<T>(items: readonly T[], limit: number): { visible: T[]; hidden: number } {
  return { visible: items.slice(0, limit), hidden: Math.max(0, items.length - limit) };
}

// `tail` identifica o fim da conversa e `heldAt` o fim que havia quando se pediram as anteriores:
// enquanto o pedido corre, ou nada de novo chega embaixo, a rolagem fica onde está.
export function followsEnd(loadingOlder: boolean, heldAt: string | null, tail: string): boolean {
  return !loadingOlder && heldAt !== tail;
}
