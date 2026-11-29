// Conta de lista longa, sem tela: quantos itens entram.

export const PAGE_SIZE = 20;

export function pageOf<T>(items: readonly T[], limit: number): { visible: T[]; hidden: number } {
  return { visible: items.slice(0, limit), hidden: Math.max(0, items.length - limit) };
}
