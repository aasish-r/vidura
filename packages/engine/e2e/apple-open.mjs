// What both tests of Apple's browsers need: to open an address where nothing can be driven, and to tell "not here yet" from "stands still".
import { execFileSync } from 'node:child_process';

/** `said`: has the page said anything yet? A simulator that has just started may take longer than `openurl` waits (ten seconds). It is asked again only while the page is silent, so a page that did open is never opened twice unnoticed. */
export async function visit(on, url, said) {
  if (on !== 'ios') { execFileSync('open', ['-a', 'Safari', url]); return; }
  for (let i = 1; !said(); i++) try { execFileSync('xcrun', ['simctl', 'openurl', 'booted', url]); return; } catch (e) { if (i === 8) throw e; process.stdout.write(`the simulator did not answer, attempt ${i}\n`); await new Promise((r) => { setTimeout(r, 10_000); }); }
}
/** Counts the seconds in which nothing was asked for. Only those in which this server ran itself: on 23 December it was kept from running for up to 91 seconds, and then nobody can say that it was the page that stood still. */
export function quiet() {
  let still = 0; setInterval(() => { still++; }, 1000).unref();
  return { heard() { still = 0; }, get seconds() { return still; } };
}
export const STILL = 15;
/** And when the browser does not even say which locks there are, it is the browser that is busy and not our page that stands still. On 23 December the answer came by itself after 29.9 seconds (51380639811), where two runs had given up after 15. */
export const BUSY = 75;
/** How long a simulator has until its browser answers, from the moment it took the address. */
export const AWAKE = Number(process.env.AWAKE ?? 120_000);
