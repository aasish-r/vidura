import { arrived } from './arrival.ts';
import 'virtual:tokens.css';
import './look/base.css';
import './look/parts.css';
import './look/screens.css';
import './look/first.css';
import './look/you.css';
import './look/track.css';
import './look/wide.css';
import { render } from 'preact';
import { App } from './app.tsx';
import { useInvite } from './screens/keys/link.tsx';
import { connect, engine } from './engine.ts';
import { startKeys } from './keys.ts';
import { keepFiles } from './offline.ts';
import { joinPhone } from './phone.ts';
import { startRouter } from './router.ts';
import { takeDrops } from './say/hand.ts';
import { followKeyboard } from './say/keyboard.ts';
import { draft, resume } from './say/say.ts';
import { offer } from './say/say-bar.tsx';
import { start } from './start.ts';
import { followTextSize } from './text-size.ts';

// The engine starts in a thread of its own while the page is drawn, and the first draw never waits for a database.
const opening = start();
startRouter();
followTextSize();
render(<App />, document.getElementById('app')!);
followKeyboard();
startKeys();
takeDrops();
void connect(() => opening);
if (arrived.invite) void useInvite(arrived.invite);
// Words shared from another app come after a half-written sentence is back in the bar, and never in its place.
void resume().then(() => joinPhone(engine, (words) => offer(draft.value ? `${draft.value}\n${words}` : words)));
keepFiles();
