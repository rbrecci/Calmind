import { attachmentError, MAX_ATTACHMENT_BYTES } from './attachment.ts';

// Da melhor para a menor. A primeira já resolve a foto comum do celular.
const ATTEMPTS = [
  { side: 1600, quality: 0.7 },
  { side: 1280, quality: 0.6 },
  { side: 1024, quality: 0.5 },
  { side: 720, quality: 0.4 },
];

export type Resize = { width: number } | { height: number };

// Basta o lado maior: o outro acompanha a proporção.
export function resizeFor({ width, height }: { width: number; height: number }, side: number): Resize | null {
  if (Math.max(width, height) <= side) return null;
  return width >= height ? { width: side } : { height: side };
}

export async function shrinkImage<T extends { size: number }>(
  source: { width: number; height: number },
  render: (resize: Resize | null, quality: number) => Promise<T>,
  discard: (image: T) => void = () => {},
): Promise<T> {
  for (const { side, quality } of ATTEMPTS) {
    const image = await render(resizeFor(source, side), quality);
    if (image.size <= MAX_ATTACHMENT_BYTES) return image;
    discard(image);
  }
  throw attachmentError('Não foi possível reduzir a imagem para menos de 1 MB. Escolha outra.');
}
