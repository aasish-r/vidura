// What a day costs, what breaks first, and the monthly bill. Run: node cost.mjs
// Prices and limits: Cloudflare docs read on 22 Dec 2026. Usage per person is an ESTIMATE; change it here.
const P = {
  // one active person, one day, two devices
  opens: 12, // app brought to front: one WebSocket upgrade, or one pull
  pushes: 30, // boxes sent (changes are gathered for 2 s before boxing)
  modelCalls: 20,
  otherApi: 5,
  sealedReminders: 4,
  rowsPerPush: 3, // measured: 2 to write, 1 later to delete
  rowsFold: 3, // one fold a week: about 10 parts written and 10 deleted
  dailyVaultMB: 8, // records after a year, folded
  attachmentsMB: 60,
  cpuMs: 3,
  objectSeconds: 1.5, // seconds an object is awake: 50 short wakes of about 30 ms
};
const workerReq = P.opens + P.modelCalls + P.otherApi; // pushes travel on the open socket
const objectReq = P.opens + P.pushes / 20 + P.sealedReminders + P.otherApi + 2 * P.modelCalls; // allowance: reserve, settle
const rows = P.pushes * P.rowsPerPush + P.rowsFold + 2 * P.sealedReminders + 2 * P.modelCalls + 5;
const gbs = P.objectSeconds * 0.125;
console.log('per person per day', { workerReq, objectReq, rows, gbs });

const free = {
  'Worker requests, 100,000 a day': 1e5 / workerReq,
  'Object requests, 100,000 a day': 1e5 / objectReq,
  'Rows written, 100,000 a day': 1e5 / rows,
  'Object time, 13,000 GB-s a day': 13000 / gbs,
  'Object storage 5 GB, records only': 5000 / P.dailyVaultMB,
  'Object storage 5 GB, with attachments': 5000 / (P.dailyVaultMB + P.attachmentsMB),
  'Rows written, if one row per record version': 1e5 / (rows + P.pushes * 5 * 2), // 5 records a push, 2 rows each
};
console.log('\nFREE PLAN: people before each limit is reached');
for (const [k, v] of Object.entries(free).sort((a, b) => a[1] - b[1])) console.log(String(Math.floor(v)).padStart(8), k);

const up = (x, unit) => Math.max(0, Math.ceil(x / unit)); // usage beyond the allowance is rounded up to the next unit
for (const [n, where] of [[10, 'object'], [1000, 'object'], [1000, 'R2'], [100000, 'object'], [100000, 'R2']]) {
  const m = 30 * n;
  const L = { plan: 5 };
  L.workerRequests = up(workerReq * m - 10e6, 1e6) * 0.3;
  L.workerCpu = up(workerReq * m * P.cpuMs - 30e6, 1e6) * 0.02;
  L.objectRequests = up(objectReq * m - 1e6, 1e6) * 0.15;
  L.objectTime = up(gbs * m - 4e5, 1e6) * 12.5;
  L.rowsWritten = up(rows * m - 50e6, 1e6) * 1;
  L.objectStorage = up((n * (P.dailyVaultMB + (where === 'object' ? P.attachmentsMB : 0))) / 1000 - 5, 1) * 0.2;
  L.r2Storage = where === 'R2' ? up((n * P.attachmentsMB) / 1000 - 10, 1) * 0.0185 : 0;
  const total = Object.values(L).reduce((a, b) => a + b);
  console.log(`\nPAID, ${n} people, attachments in ${where}: $${total.toFixed(2)} a month, ${((100 * total) / n).toFixed(2)} US cents each`);
  console.log('  ' + Object.entries(L).filter(([, v]) => v).map(([k, v]) => `${k} $${v.toFixed(2)}`).join(' · '));
}
