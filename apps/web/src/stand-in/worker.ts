// The demo's engine in a worker of its own, so a long answer never holds up the page.
import { serve } from '@vidura/engine/wire';
import { standIn } from './meera.ts';

serve(self as never).attach(standIn(new URLSearchParams(self.location.search).get('at') || undefined));
