// Sealed facts -> every password a bank might have built from them. The file itself says which one is right.
const up = (s) => s.toUpperCase(), lo = (s) => s.toLowerCase();

export function pieces(f) {
  const [y, m, d] = f.dob.split('-');
  const letters = f.names.map((n) => n.replace(/[^A-Za-z]/g, ''));
  const firsts = f.names.map((n) => n.trim().split(/\s+/)[0].replace(/[^A-Za-z]/g, ''));
  const name4 = [...new Set([...letters, ...firsts].map((n) => n.slice(0, 4)))];
  return {
    N4: name4.map(up), n4: name4.map(lo),
    DDMM: [d + m], MMDD: [m + d], DDMMYY: [d + m + y.slice(2)], DDMMYYYY: [d + m + y], MMYYYY: [m + y], YYYYMMDD: [y + m + d],
    CUST: f.customerIds ?? [], PAN: f.pan ? [up(f.pan)] : [], pan: f.pan ? [lo(f.pan)] : [],
    C4: f.cardLast4 ?? [], M5: f.mobile ? [f.mobile.slice(-5)] : [], M4: f.mobile ? [f.mobile.slice(-4)] : [], M10: f.mobile ? [f.mobile] : [],
    ACC: f.accounts ?? [], AT: ['@'],
  };
}
// Ordered by how many issuers are reported to use the shape. Issuer hints only move a shape to the front.
export const SHAPES = [
  'N4 DDMM', 'n4 DDMM', 'CUST', 'DDMMYYYY', 'PAN', 'M5 DDMMYY', 'N4 C4', 'n4 C4', 'DDMMYYYY C4', 'C4 DDMM', 'DDMM C4',
  'DDMM', 'MMYYYY', 'DDMMYY', 'N4 DDMMYY', 'n4 DDMMYY', 'N4 CUST', 'CUST DDMMYYYY', 'CUST AT DDMMYYYY', 'DDMM AT M4', 'M10',
  'ACC', 'pan', 'PAN DDMMYYYY', 'pan DDMMYYYY', 'N4 DDMMYYYY', 'n4 DDMMYYYY', 'YYYYMMDD', 'MMDD',
];
export const FIRST = { // issuer -> shapes to try first; see docs/research/r5-money.md for the source of each
  'hdfc:account': ['CUST'], 'hdfc:card': ['N4 DDMM', 'N4 C4'], 'icici': ['n4 DDMM'], 'axis': ['N4 DDMM', 'N4 CUST'],
  'federal': ['N4 DDMM'], 'indusind': ['N4 DDMM', 'CUST'], 'kotak:card': ['MMYYYY', 'n4 DDMM'], 'rbl': ['N4 DDMMYY'],
  'sbi:account': ['M5 DDMMYY'], 'sbi:card': ['DDMMYYYY C4'], 'cas': ['PAN', 'PAN DDMMYYYY'],
};
export function* candidates(facts, issuer) {
  const p = pieces(facts), seen = new Set();
  for (const shape of [...(FIRST[issuer] ?? []), ...SHAPES]) {
    let acc = [''];
    for (const k of shape.split(' ')) acc = acc.flatMap((a) => p[k].map((v) => a + v));
    for (const pw of acc) if (pw && !seen.has(pw)) { seen.add(pw); yield { shape, pw }; }
  }
}
