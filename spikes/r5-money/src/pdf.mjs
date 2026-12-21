import { getDocument, PasswordException, PasswordResponses } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { candidates } from './passwords.mjs';

// Opens a statement by offering candidates through pdf.js's own password callback: the file is parsed once.
export async function open(bytes, facts, issuer) {
  const it = candidates(facts, issuer);
  let tried = 0, last = null;
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
  task.onPassword = (give) => {
    const n = it.next();
    if (n.done) { task.destroy(); return; }
    last = n.value; tried++; give(n.value.pw);
  };
  let timer;
  try {
    const doc = await task.promise;
    return { ok: true, doc, tried, shape: last?.shape ?? null }; // the shape is remembered per issuer, the password never is
  } catch (e) {
    return { ok: false, tried, reason: /password/i.test(e?.name ?? '') || tried ? 'no-password-fits' : 'unreadable' };
  } finally { clearTimeout(timer); }
}

// Text with positions -> rows of cells. Rows are items whose baselines agree within 2 points.
export async function rows(doc) {
  const out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const { items } = await page.getTextContent();
    const cells = items.filter((i) => i.str?.trim()).map((i) => ({ x: i.transform[4], r: i.transform[4] + i.width, y: i.transform[5], s: i.str.trim() }));
    cells.sort((a, b) => b.y - a.y || a.x - b.x);
    let row = null;
    for (const c of cells) {
      if (!row || Math.abs(row.y - c.y) > 2) out.push(row = { page: n, y: c.y, cells: [] });
      row.cells.push(c);
    }
  }
  return out;
}
export const hasText = (rs) => rs.reduce((n, r) => n + r.cells.length, 0) > 5; // otherwise it is a scan
