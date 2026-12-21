import 'virtual:tokens.css';
import './look/base.css';
import './look/parts.css';
import './look/screens.css';
import './look/wide.css';
import { render } from 'preact';
import { App } from './app.tsx';
import { connect } from './engine.ts';
import { startKeys } from './keys.ts';
import { keepFiles } from './offline.ts';
import { startRouter } from './router.ts';
import { followKeyboard } from './say/keyboard.ts';
import { resume } from './say/say.ts';
import { start } from './start.ts';
import { followTextSize } from './text-size.ts';

// The page is drawn before the engine is asked for anything, so the first draw never waits for a database.
startRouter();
followTextSize();
render(<App />, document.getElementById('app')!);
followKeyboard();
startKeys();
void connect(start());
void resume();
keepFiles();
