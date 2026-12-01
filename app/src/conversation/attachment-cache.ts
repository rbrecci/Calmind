// Cache dos anexos baixados: cada arquivo vem uma vez, e tudo some quando a sessão troca.
export type CachedFile = { uri: string; size: number };

export type CacheStore = {
  find(name: string): CachedFile | null;
  download(url: string, name: string): Promise<CachedFile>;
  remove(name: string): void;
  clear(): void;
};

export function createAttachmentCache(store: CacheStore) {
  const ready = new Map<string, string>();
  const pending = new Map<string, Promise<string>>();
  let generation = 0;

  async function fetchFile(url: string, name: string, size: number): Promise<string> {
    const started = generation;
    const known = store.find(name);
    if (known?.size === size) return known.uri;
    try {
      const file = await store.download(url, name);
      // Saiu da conta no meio, ou o download veio cortado: o arquivo não fica.
      if (started !== generation || file.size !== size) throw new Error('Anexo descartado.');
      return file.uri;
    } catch (error) {
      store.remove(name);
      throw error;
    }
  }

  return {
    peek: (name: string): string | null => ready.get(name) ?? null,
    get(url: string, name: string, size: number): Promise<string> {
      const running = pending.get(name);
      if (running) return running;
      // Passa sempre pelo disco: o Android pode esvaziar o cache com o app aberto.
      const request = fetchFile(url, name, size).then((uri) => { ready.set(name, uri); return uri; }, (error: unknown) => {
        ready.delete(name);
        throw error;
      });
      pending.set(name, request);
      const forget = () => { if (pending.get(name) === request) pending.delete(name); };
      request.then(forget, forget);
      return request;
    },
    forget(name: string) {
      ready.delete(name);
      store.remove(name);
    },
    clear() {
      generation++;
      ready.clear();
      pending.clear();
      store.clear();
    },
  };
}
