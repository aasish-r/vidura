// Hearing a sentence. Speech is turned into words on the device or not at all: we never fall back in silence to a
// service that listens elsewhere. The phone's shell can put its own ear here with `useEar`.
export type Heard = { words: string; final: boolean };
export type Trouble = 'refused' | 'none' | 'fetching';
export interface Ear { listen(on: (h: Heard) => void, ended: (why?: Trouble) => void): () => void }

/** The part of the browser's speech interface that we use. TypeScript does not know the on-device half yet. */
interface Recognition extends EventTarget {
  lang: string; interimResults: boolean; processLocally: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
interface RecognitionType {
  new (): Recognition;
  available?(o: { langs: string[]; processLocally: true }): Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>;
  install?(o: { langs: string[]; processLocally: true }): Promise<boolean>;
}

const browserEar: Ear = {
  listen(on, ended) {
    const Type = (globalThis as { SpeechRecognition?: RecognitionType }).SpeechRecognition;
    let stop = () => {}, over = false;
    void (async () => {
      const lang = navigator.language, where = { langs: [lang], processLocally: true as const };
      const can = Type?.available ? await Type.available(where).catch(() => 'unavailable' as const) : 'unavailable';
      if (over) return;
      if (!Type || can === 'unavailable') return ended('none');
      if (can !== 'available') { void Type.install?.(where); return ended('fetching'); }
      const r = new Type();
      r.lang = lang; r.interimResults = true; r.processLocally = true;
      let trouble: Trouble | undefined;
      r.onresult = (e) => {
        const parts = Array.from(e.results);
        on({ words: parts.map((p) => p[0].transcript).join('').trim(), final: parts.every((p) => p.isFinal) });
      };
      r.onerror = (e) => { if (e.error === 'not-allowed') trouble = 'refused'; else if (e.error !== 'aborted' && e.error !== 'no-speech') trouble = 'none'; };
      r.onend = () => ended(trouble);
      stop = () => r.stop();
      r.start();
    })();
    return () => { over = true; stop(); };
  },
};
export let ear: Ear = browserEar;
export const useEar = (e: Ear) => { ear = e; };
