import { arrived } from './arrival.ts';
import 'virtual:tokens.css';
import './look/base.css';
import './look/parts.css';
import './look/screens.css';
import './look/first.css';
import './look/you.css';
import './look/track.css';
import './look/wide.css';
import './look/contrast.css';
import { render } from 'preact';
import { App } from './app.tsx';
import { useInvite } from './screens/keys/link.tsx';
import { connect, engine } from './engine.ts';
import { startInvite } from './invited.ts';
import { onlyGoogle } from './google-on.ts';
import { startKeys } from './keys.ts';
import { keepFiles } from './offline.ts';
import { joinPhone, phone } from './phone.ts';
import { noteMistakes } from './mistakes.ts';
import { CannotShow, Safe } from './parts/cannot-show.tsx';
import { putBackRewrites } from './rewrites.ts';
import { go, startRouter } from './router.ts';
import { takeDrops } from './say/hand.ts';
import { followKeyboard } from './say/keyboard.ts';
import { resume } from './say/say.ts';
import { offer } from './say/say-bar.tsx';
import { start } from './start.ts';
import { followTextSize } from './text-size.ts';

// Back from Google with a no, or with an answer that nobody here asked for: the page has nothing to do, and is loaded afresh before the engine has begun.
const google = arrived.way !== undefined ? await import('./google-way.ts') : arrived.google !== undefined ? await import('./google.ts') : arrived.mail !== undefined ? await import('./mail.ts') : undefined; await google?.turnedAway(phone);
// The engine starts in a thread of its own while the page is drawn, and the first draw never waits for a database.
const opening = start();
startRouter();
followTextSize();
noteMistakes(engine);
// One turn for everybody else before the long one: the engine's thread was asked for a moment ago, and a browser starts it only when this script takes a break.
await new Promise((go) => { setTimeout(go); });
render(<Safe instead={() => <main class="cannot"><CannotShow /></main>}><App /></Safe>, document.getElementById('app')!);
followKeyboard();
startKeys();
takeDrops();
void connect(() => opening);
void google?.fromGoogle(engine); if (onlyGoogle && !google) void (arrived.phone ? import('./google-app.ts').then((g) => { g.forTheApp(); }) : import('./google-way.ts').then((g) => { g.saidThen(); }));
startInvite(useInvite, !!google);
// Words shared from another app come after a half-written sentence is back in the bar. `offer` puts them under it.
void resume().then(() => joinPhone(engine, (words) => offer(words, 'shared'), (id) => go({ to: 'note', id })));
void putBackRewrites();
keepFiles();
