// The newest PDF lock (AES-256, revision 6) is slow on purpose: pdf.js needs about 100 ms for each wrong password, so a hundred tries would take ten seconds
// here and far longer on a phone. The browser's own cryptography does the same check about nine times faster. This finds which password is right; pdf.js still opens the file.
const latin = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };

/** A PDF string, "<48656c>" or "(Hel\\154o)", as bytes. */
function bytesOf(s: string): Uint8Array | undefined {
  if (s[0] === '<') { const h = /^<([0-9a-fA-F\s]*)>/.exec(s)?.[1].replace(/\s/g, ''); return h ? Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16)) : undefined; }
  if (s[0] !== '(') return undefined;
  const out: number[] = [], plain: Record<string, number> = { n: 10, r: 13, t: 9, b: 8, f: 12 };
  for (let i = 1, deep = 1; i < s.length; i++) {
    let c = s[i];
    if (c === '\\') {
      c = s[++i] ?? ''; const oct = /^[0-7]{1,3}/.exec(s.slice(i, i + 3))?.[0];
      if (oct) { out.push(parseInt(oct, 8) & 255); i += oct.length - 1; } else if (c === '\r' || c === '\n') { if (c === '\r' && s[i + 1] === '\n') i++; } else out.push(plain[c] ?? c.charCodeAt(0));
      continue;
    }
    if (c === '(') deep++; else if (c === ')' && --deep === 0) return Uint8Array.from(out);
    out.push(c.charCodeAt(0));
  }
  return undefined;
}

/** The check value of the lock, or undefined when the file has another kind of lock or hides it well. Then pdf.js tries the passwords itself. */
function checkValue(file: Uint8Array): Uint8Array | undefined {
  // The dictionary of the lock is never itself locked or compressed, and nearly always near the end.
  for (const part of [file.subarray(Math.max(0, file.length - 200_000)), file]) {
    const s = latin(part), at = s.search(/\/Filter\s*\/Standard/); if (at < 0) continue;
    const open = Math.max(0, s.lastIndexOf('obj', at)), dict = s.slice(open, at + 4000); if (!/\/R\s*6\b/.test(dict)) return undefined;
    const u = /\/U\s*(?=[<(])/.exec(dict), v = u && bytesOf(dict.slice(u.index + u[0].length)); return v && v.length >= 48 ? v : undefined;
  }
  return undefined;
}

async function hash(password: Uint8Array, salt: Uint8Array): Promise<Uint8Array> {
  const c = crypto.subtle; let K = new Uint8Array(await c.digest('SHA-256', new Uint8Array([...password, ...salt])));
  for (let i = 0; ; i++) {
    const one = new Uint8Array([...password, ...K]), many = new Uint8Array(one.length * 64); for (let k = 0; k < 64; k++) many.set(one, k * one.length);
    const key = await c.importKey('raw', K.slice(0, 16), 'AES-CBC', false, ['encrypt']), E = new Uint8Array(await c.encrypt({ name: 'AES-CBC', iv: K.slice(16, 32) }, key, many)).slice(0, many.length);
    let sum = 0; for (let k = 0; k < 16; k++) sum += E[k];
    K = new Uint8Array(await c.digest(['SHA-256', 'SHA-384', 'SHA-512'][sum % 3], E)); if (i >= 63 && E[E.length - 1] <= i - 31) return K.slice(0, 32);
  }
}

/** A quick test for one password, when the file has this lock. */
export function quickCheck(file: Uint8Array): ((password: string) => Promise<boolean>) | undefined {
  const U = checkValue(file); if (!U) return undefined;
  return async (password) => { const h = await hash(new TextEncoder().encode(password).slice(0, 127), U.slice(32, 40)); return h.every((b, i) => b === U[i]); };
}
