import type { Modality } from '../api/types.ts';

const MODALITY_LABELS: Record<Modality, string> = {
  online: 'Online',
  presencial: 'Presencial',
  ambos: 'Online e presencial',
};

export function modalityLabel(modality: Modality | null): string | null {
  return modality === null ? null : MODALITY_LABELS[modality];
}
