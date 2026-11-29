// Arquivos da conversa no aparelho: escolher, comprimir, baixar, abrir e apagar.
// É dado de saúde: tudo fica no cache do app, com nome sem dado pessoal, e some quando a sessão troca.
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File as DeviceFile, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { imageHeaders } from '@/api';
import type { AttachmentUpload, MessageAttachment } from '@/api';
import { attachmentKind, cachedName, extensionFor, validateAttachment } from './attachment';
import { createAttachmentCache, type CacheStore } from './attachment-cache';
import { shrinkImage } from './image-shrink';

// Na web não há sistema de arquivos: o conteúdo vive em endereços `blob:` da própria página.
const web = Platform.OS === 'web';
const FOLDER = 'anexos';
// Cópias que os seletores, o compressor e o gravador deixam no cache.
const TEMPORARY = ['Audio', 'DocumentPicker', 'ImageManipulator', 'ImagePicker'];

function folder() {
  const directory = new Directory(Paths.cache, FOLDER);
  directory.create({ idempotent: true, intermediates: true });
  return directory;
}

const deviceStore: CacheStore = {
  find(name) {
    const file = new DeviceFile(Paths.cache, FOLDER, name);
    return file.exists ? { uri: file.uri, size: file.size } : null;
  },
  async download(url, name) {
    const file = new DeviceFile(folder(), name);
    // `data:` só existe no mock.
    if (url.startsWith('data:')) file.write(url.slice(url.indexOf(',') + 1), { encoding: 'base64' });
    else await DeviceFile.downloadFileAsync(url, file, { headers: imageHeaders(), idempotent: true });
    return { uri: file.uri, size: file.size };
  },
  remove(name) {
    const file = new DeviceFile(Paths.cache, FOLDER, name);
    if (file.exists) file.delete();
  },
  clear() {
    for (const name of [FOLDER, ...TEMPORARY]) {
      const directory = new Directory(Paths.cache, name);
      if (directory.exists) directory.delete();
    }
  },
};

const webFiles = new Map<string, { uri: string; size: number }>();

const webStore: CacheStore = {
  find: (name) => webFiles.get(name) ?? null,
  async download(url, name) {
    const response = await fetch(url, url.startsWith('data:') ? undefined : { headers: imageHeaders() });
    if (!response.ok) throw new Error('Download recusado.');
    const blob = await response.blob();
    const file = { uri: URL.createObjectURL(blob), size: blob.size };
    webFiles.set(name, file);
    return file;
  },
  remove(name) {
    const file = webFiles.get(name);
    if (file) URL.revokeObjectURL(file.uri);
    webFiles.delete(name);
  },
  clear() {
    [...webFiles.keys()].forEach((name) => webStore.remove(name));
  },
};

const cache = createAttachmentCache(web ? webStore : deviceStore);

// O que o próprio aparelho acabou de mandar no mock já é um arquivo local.
const isLocal = (url: string) => url.startsWith('file:') || url.startsWith('blob:');

export function readyAttachment(messageId: number, { url, mime }: MessageAttachment): string | null {
  return isLocal(url) ? url : cache.peek(cachedName(messageId, mime));
}

export async function resolveAttachment(messageId: number, { url, mime, size }: MessageAttachment): Promise<string> {
  return isLocal(url) ? url : cache.get(url, cachedName(messageId, mime), size);
}

export function forgetAttachment(messageId: number, { mime }: MessageAttachment): void {
  cache.forget(cachedName(messageId, mime));
}

export function clearAttachmentFiles(): void {
  try {
    cache.clear();
  } catch {
    // Roda dentro da troca de token: falha ao apagar não pode impedir a saída da conta.
  }
}

// Só apaga o que está no cache do app: um endereço de fora seria o original da pessoa.
export function discardFile(uri: string): void {
  if (web || !uri.startsWith(Paths.cache.uri)) return;
  try {
    const file = new DeviceFile(uri);
    if (file.exists) file.delete();
  } catch {
    // O que sobrar é apagado na troca de sessão.
  }
}

async function sizeOf(uri: string): Promise<number> {
  return web ? (await (await fetch(uri)).blob()).size : new DeviceFile(uri).size;
}

// Guarda o que vai ser enviado com nome neutro e já barra o que o servidor recusaria.
export async function stageUpload(uri: string, mimeType: string, durationSeconds?: number): Promise<AttachmentUpload> {
  const kind = attachmentKind(mimeType)!;
  const name = `anexo.${extensionFor(mimeType)}`;
  if (web) {
    const blob = await (await fetch(uri)).blob();
    validateAttachment({ mimeType, size: blob.size });
    return { kind, uri, name, mimeType, size: blob.size, durationSeconds, file: new Blob([blob], { type: mimeType }) };
  }
  const staged = new DeviceFile(folder(), `envio-${Date.now()}.${extensionFor(mimeType)}`);
  await new DeviceFile(uri).move(staged);
  const target = staged.uri;
  const size = new DeviceFile(target).size;
  try {
    validateAttachment({ mimeType, size });
  } catch (error) {
    discardFile(target);
    throw error;
  }
  return { kind, uri: target, name, mimeType, size, durationSeconds, bytes: () => new DeviceFile(target).bytes() };
}

export async function pickPhoto(): Promise<AttachmentUpload | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (result.canceled || !result.assets.length) return null;
  const asset = result.assets[0];
  // Sempre recomprime, mesmo a que já caberia: o JPEG novo sai sem os metadados da foto (local, aparelho).
  const image = await shrinkImage(asset, async (resize, quality) => {
    const context = ImageManipulator.manipulate(asset.uri);
    if (resize) context.resize(resize);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ compress: quality, format: SaveFormat.JPEG });
    return { uri: saved.uri, size: await sizeOf(saved.uri) };
  }, (tooBig) => discardFile(tooBig.uri));
  discardFile(asset.uri);
  return stageUpload(image.uri, 'image/jpeg');
}

export async function pickDocument(): Promise<AttachmentUpload | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
  if (result.canceled || !result.assets.length) return null;
  const asset = result.assets[0];
  return { ...await stageUpload(asset.uri, 'application/pdf'), title: asset.name };
}

export async function openDocument(uri: string): Promise<void> {
  if (web) {
    window.open(uri, '_blank');
    return;
  }
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Abrir documento' });
}
