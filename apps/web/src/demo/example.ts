// The demo's engine in a worker of its own, so a long answer never holds up the page.
import { serve } from '@vidura/engine/wire';
import { demoLife, newLife } from './life.ts';

const page = serve(self as never);
const at = new URLSearchParams(self.location.search).get('at');
if (at === 'new') page.attach(newLife()); else void demoLife(at || undefined).then((life) => page.attach(life));
