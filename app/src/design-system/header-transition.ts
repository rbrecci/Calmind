// Contas do recolhimento do topo do início. As que rodam a cada quadro da rolagem levam
// 'worklet', para correr na thread de UI.

// Rolagem em que a barra compacta termina de descer, e onde o encaixe para. A folha do conteúdo
// começa `overlap` antes do fim do destaque; parando aqui ela fica logo abaixo da barra, sem
// precisar empurrar o conteúdo no meio da rolagem.
export function compactOffset(expandedHeight: number, barHeight: number, overlap: number): number {
  return Math.max(0, expandedHeight - overlap - barHeight);
}

// De 0 (destaque inteiro) a 1 (barra no lugar), no último trecho antes do encaixe.
export function headerProgress(offset: number, rest: number, barHeight: number): number {
  'worklet';
  const range = Math.min(barHeight, rest);
  if (range <= 0) return 0;
  return Math.min(1, Math.max(0, (offset - (rest - range)) / range));
}

// Com "reduzir movimento" sobra só o esmaecimento.
export function compactBarFrame(progress: number, barHeight: number, reduced: boolean): { opacity: number; translateY: number } {
  'worklet';
  return { opacity: progress, translateY: reduced ? 0 : (progress - 1) * barHeight };
}
