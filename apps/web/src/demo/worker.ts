// The demo's engine in a worker of its own, so a long answer never holds up the page.
import { serve } from '@vidura/engine/wire';
import { demoLife } from './life.ts';

const page = serve(self as never);
void demoLife(new URLSearchParams(self.location.search).get('at') || undefined).then((life) => page.attach(life));
