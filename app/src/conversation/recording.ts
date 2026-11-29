import type { RecordingOptions } from 'expo-audio';

// A 32 kbps, 3 minutos dão cerca de 700 KB: folga sob o limite de 1 MB do servidor.
export const MAX_RECORDING_SECONDS = 180;
const MIN_RECORDING_MS = 1000;

export const RECORDING_OPTIONS = {
  extension: '.m4a',
  sampleRate: 22050,
  numberOfChannels: 1,
  bitRate: 32000,
  // `maxFileSize` é a segunda trava: o gravador para sozinho se o aparelho passar da taxa pedida.
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac', maxFileSize: 1_000_000 },
  ios: { outputFormat: 'aac ', audioQuality: 32 },
  web: { mimeType: 'audio/mp4', bitsPerSecond: 32000 },
} satisfies RecordingOptions;

export function recordingLimitReached(durationMillis: number): boolean {
  return durationMillis >= MAX_RECORDING_SECONDS * 1000;
}

// Toque sem querer: o gravador do Android nem fecha um arquivo válido tão curto.
export function recordingTooShort(durationMillis: number): boolean {
  return durationMillis < MIN_RECORDING_MS;
}
