// The hidden folder of this app in the person's own Drive, as a browser reaches it at /g (issue 171). Fetched only there, when Google has said yes.
import type { Folder } from './google-flow.ts';
import { b64 } from './google-key.ts';

const DRIVE = 'https://www.googleapis.com';
/** The folder, over the leave. It is asked for files of this app alone, and the leave reaches no others. */
export function folder(leave: string): Folder {
  const ask = async (at: string, more: RequestInit = {}): Promise<Response> => { const r = await fetch(DRIVE + at, { ...more, headers: { ...more.headers, authorization: `Bearer ${leave}` }, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`Google: ${r.status}`); return r; };
  return {
    async all() {
      const { files = [] } = await (await ask(`/drive/v3/files?${new URLSearchParams({ spaces: 'appDataFolder', fields: 'files(id)', orderBy: 'createdTime desc', pageSize: '20' })}`)).json() as { files?: { id: string }[] };
      return Promise.all(files.map(async ({ id }) => ({ id, words: await (await ask(`/drive/v3/files/${encodeURIComponent(id)}?alt=media`)).text() })));
    },
    async put(words) {
      const cut = `key-${b64(crypto.getRandomValues(new Uint8Array(16)))}`, part = (type: string, x: string) => `--${cut}\r\ncontent-type: ${type}\r\n\r\n${x}\r\n`;
      const r = await ask('/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${cut}` }, body: `${part('application/json', JSON.stringify({ name: 'vidura-key.json', parents: ['appDataFolder'] }))}${part('application/json', words)}--${cut}--` });
      const { id } = await r.json() as { id?: string }; if (!id) throw new Error('no file'); return id;
    },
    async drop(id) { await ask(`/drive/v3/files/${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  };
}
