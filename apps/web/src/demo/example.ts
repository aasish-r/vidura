// The demo's engine in a worker of its own, so a long answer never holds up the page.
import { serve } from '@vidura/engine/wire';
import { calendarLife, countedLife, demoLife, newLife, stepLife } from './life.ts';

const page = serve(self as never);
const at = self.name.replace(/^at /, '');                          // the thread's name says at which moment: see start.ts
/** As in somebody's own app (worker.ts): the pages that the first screen does not need come in the quiet after it, and are there when the connection goes. */
const breath = () => new Promise<void>((go) => { setTimeout(go); }), begins = (life: ReturnType<typeof newLife>) => { page.attach(life); setTimeout(() => { void life.ready(breath).catch(() => { /* the page that needs it asks again */ }); }, 500); };
if (at === 'new') begins(newLife()); else if (at === 'ask' || at === 'counted') void countedLife(at).then((life) => page.attach(life)); else if (at === 'step') void stepLife().then((life) => page.attach(life)); else if (at === 'calendar') void calendarLife().then((life) => page.attach(life)); else void demoLife(at || undefined).then((life) => page.attach(life));
