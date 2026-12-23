// Before anything of ours is opened in a simulator that has just started: does its browser answer when it is asked for its locks? Nothing of the engine is loaded here, and the store is not touched.
// On 23 December it did not, twice (51253331038, 51313515923): no answer from the first second on, before the engine had asked for its store. The first start then stood still, and it looked like a lock of ours that nobody gave back.
const here = new URL(location.href), wait = (ms) => new Promise((r) => setTimeout(r, ms)), tell = (awake) => fetch('/result', { method: 'POST', body: JSON.stringify({ on: here.searchParams.get('on'), awake, ms: performance.now() }) });
const answers = () => navigator.locks.request('awake', () => navigator.locks.query()).then(() => true);
if (await Promise.race([answers(), wait(10_000)])) { await tell(true); location.replace(here.searchParams.get('to')); }
else { await tell(false); location.reload(); }       // a page of its own asks again, because a question that got no answer may never get one
