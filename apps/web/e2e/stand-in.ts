// The build that the page tests look at has somebody in the place of the AI: said.ts. Only that build (`--mode pictures`), and there only for a page that asks for it (`ear` in errors.ts), so the tests with a whole service still go through the real relay.
import type { Plugin } from 'vite';

const said = `${import.meta.dirname}/said.ts`, put = (code: string, from: string | RegExp, to: string): string => { const out = code.replace(from, to); if (out === code) throw new Error('the line for the stand-in is not where it was'); return out; };
export const standIn = (): Plugin => ({
  name: 'vidura-stand-in', enforce: 'pre',
  transform(code, id) {
    // The name of the thread says what its page wants: ` ear`, with the yes given long ago, or ` ear?`, and then the yes is still to be asked for. ` ear+`: memories go along as well (docs/decisions/263), which are switched off in the product. Without a line to the network nobody answers.
    if (id.endsWith('/packages/engine/src/worker.ts')) {
      const relay = "const EAR = /ear([?+]?)$/.exec(self.name), heardBy = !EAR ? {} : { relay: async (job, input) => (navigator.onLine ? job === 'act' ? said(input, true) : EAR[1] === '+' ? worded(job, input) : undefined : undefined) ?? { ok: false, why: navigator.onLine ? 'resting' : 'offline' }, ...(EAR[1] === '+' ? { weighs: () => true } : {}) };\nif (EAR?.[1] === '+') letMemoriesGo();\nconst yes = (h) => { if (EAR && EAR[1] !== '?' && !h.store.find('reads:model')) void h.run({ do: 'connect', source: 'model', on: true }); return h; };\n";
      return put(put(put(code, /\nconst LOCK = /, `\nimport { said, worded } from '${said}';\nimport { letMemoriesGo } from '@vidura/assistant/jobs';\n${relay}const LOCK = `), /host = createEngine\(\{ \.\.\.life, \.\.\.\(joins/, 'host = createEngine({ ...life, ...heardBy, ...(joins'), 'host = createEngine({ ...life, shown: day,', 'host = createEngine({ ...life, ...heardBy, shown: day,').replaceAll('page.attach(host);', 'page.attach(yes(host));');
    }
    if (id.endsWith('/apps/web/src/demo/life.ts')) return put(code, "return answerOf(HERS_SAID, input) ?? {", "return answerOf(HERS_SAID, input) ?? said(input) ?? {").replace(/\nconst HERS_SAID/, `\nimport { said } from '${said}';\nconst HERS_SAID`);
    return undefined;
  },
});
