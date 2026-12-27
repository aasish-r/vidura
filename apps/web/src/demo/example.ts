// The demo's engine in a worker of its own, so a long answer never holds up the page.
import { serve } from '@vidura/engine/wire';
import { calendarLife, countedLife, demoLife, newLife, stepLife } from './life.ts';

const page = serve(self as never);
const at = self.name.replace(/^at /, '');                          // the thread's name says at which moment: see start.ts
if (at === 'new') page.attach(newLife()); else if (at === 'ask' || at === 'counted') void countedLife(at).then((life) => page.attach(life)); else if (at === 'step') void stepLife().then((life) => page.attach(life)); else if (at === 'calendar') void calendarLife().then((life) => page.attach(life)); else void demoLife(at || undefined).then((life) => page.attach(life));
