// Counts, from Apple's public review feeds, of how many low-star reviews mention paying. No names and no text are kept.
// The feed gives the newest reviews only and changes daily, so a second run will differ. Run: node spikes/r7/reviews.mjs
const apps = [['YNAB', 1010865877, 'us'], ['Motion', 1580440623, 'us'], ['Structured', 1499198946, 'us'], ['Bearable', 1482581097, 'us'], ['Migraine Buddy', 975074413, 'us'], ['Medisafe', 573916946, 'us'], ['CRED', 1428580080, 'in'], ['Cozi', 407108860, 'us'], ['ChatGPT', 6448311069, 'in'], ['Gemini', 6477489729, 'gb']];
const paying = /\bpay|paid|charg|subscri|trial|\$|not free|free version|premium|refund|billing/i, care = /doctor|medical team|provider|consultant|neurolog/i;
let low = 0, pay = 0;
for (const [name, id, country] of apps) {
  const seen = [];
  for (const page of [1, 2]) try {
    const r = await fetch(`https://itunes.apple.com/${country}/rss/customerreviews/page=${page}/id=${id}/sortby=mostrecent/json`);
    for (const e of (await r.json()).feed.entry ?? []) if (e['im:rating']) seen.push({ stars: +e['im:rating'].label, text: `${e.title.label} ${e.content.label}`, day: e.updated.label.slice(0, 10) });
  } catch { /* a missing page is no reviews */ }
  const bad = seen.filter((x) => x.stars <= 2), p = bad.filter((x) => paying.test(x.text)), five = seen.filter((x) => x.stars === 5);
  low += bad.length; pay += p.length;
  const days = seen.map((x) => x.day).sort();
  console.log(`${name.padEnd(15)} ${String(seen.length).padStart(3)} reviews, ${days[0]} to ${days.at(-1)}; one or two stars ${bad.length}, of which mention paying ${p.length}; five stars ${five.length}, of which mention a doctor or provider ${five.filter((x) => care.test(x.text)).length}`);
}
console.log(`All: ${low} low, ${pay} mention paying`);
