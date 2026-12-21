import PDFDocument from 'pdfkit';
import { createWriteStream, mkdirSync } from 'node:fs';
import { FACTS } from '../fixtures/facts.mjs';
const dir = new URL('../fixtures/out/', import.meta.url); mkdirSync(dir, { recursive: true });
const inr = (m) => (m / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 });
export const LINES = [ // invented, in paise
  ['14/12/26', 'UPI-BLUE TOKAI-SAMPLE COFFEE', '600000000101', -36000],
  ['14/12/26', 'UPI-METRO CARD RECHARGE', '600000000102', -50000],
  ['15/12/26', 'ACH D- SAMPLE MUTUAL FUND SIP', 'NACH0000201', -500000],
  ['15/12/26', 'UPI-AIRTEL-BILL PAYMENT', '600000000103', -79900],
  ['16/12/26', 'UPI-BIGBASKET SAMPLE ORDER THAT|WRAPS TO A SECOND LINE', '600000000104', -126000],
  ['16/12/26', 'ATM CASH WDL SAMPLE BRANCH', 'ATM00000301', -500000],
  ['17/12/26', 'UPI-SWIGGY-SAMPLE', '600000000105', -42000],
  ['17/12/26', 'UPI-UBER-SAMPLE', '600000000106', -31000],
  ['17/12/26', 'CREDIT CARD BILL PAYMENT XX4321', 'BPAY0000401', -1230000],
  ['17/12/26', 'UPI-REFUND-SAMPLE SHOP', '600000000107', 99900],
];
function write(name, opts, broken = false) {
  return new Promise((res) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36, ...opts });
    const s = createWriteStream(new URL(name, dir)); doc.pipe(s); s.on('finish', res);
    doc.fontSize(9).text('SAMPLE BANK. INVENTED STATEMENT FOR TESTS. NOT A REAL ACCOUNT.', 36, 40);
    let bal = 5500000; doc.text(`Opening Balance : ${inr(bal)}`, 36, 60);
    const X = { d: 36, t: 95, r: 285, w: 370, c: 435, b: 500 }, R = (s, x, y) => doc.text(s, x, y, { width: 58, align: 'right', lineBreak: false });
    let y = 90; doc.text('Date', X.d, y).text('Narration', X.t, y).text('Ref No', X.r, y); R('Withdrawal', X.w, y); R('Deposit', X.c, y); R('Balance', X.b, y);
    LINES.forEach(([d, t, ref, m], i) => {
      y += 18; bal += m; const [a, b] = t.split('|');
      doc.text(d, X.d, y).text(a, X.t, y, { lineBreak: false }).text(ref, X.r, y, { lineBreak: false });
      R(inr(Math.abs(m) + (broken && i === 3 ? 10000 : 0)), m < 0 ? X.w : X.c, y); R(inr(bal), X.b, y);
      if (b) { y += 11; doc.text(b, X.t, y); }
    });
    doc.text(`Closing Balance : ${inr(bal)}`, 36, y + 30); doc.end();
  });
}
const enc = (pdfVersion, userPassword) => ({ pdfVersion, userPassword, ownerPassword: 'owner-secret-for-tests' });
await write('plain.pdf', {});
await write('broken.pdf', {}, true);
await write('rc4-128.pdf', enc('1.4', 'MEER0703'));                       // name + day and month
await write('aes-128.pdf', enc('1.7', FACTS.customerIds[0]));             // customer number
await write('aes-256.pdf', enc('1.7ext3', '43210070391'));                 // last five of the mobile + DDMMYY
await write('own-code.pdf', enc('1.7', '7319'));                           // a code the person chose: no recipe can know it
