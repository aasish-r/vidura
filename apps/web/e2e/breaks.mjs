// Tests of the tests: breaks one rule at a time, builds, and expects the test that guards it to fail. `node e2e/breaks.mjs`
// It breaks copies, several side by side, and changes no file here. `node e2e/breaks.mjs world` for those that need the server too. SHARE=0/2 runs a half of them. Words of a fault's name run only those: `node e2e/breaks.mjs 'a sent sentence'`.
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, existsSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { pick } from '../../../tools/safe/changed.ts';

const root = path.resolve(import.meta.dirname, '../../..');
/** What is broken, in which file, what is replaced by what, and the test that must notice. */
const BREAKS = [
  ['the question takes the place of a tab that is open already', '../extension/src/browser.ts', 'await c.tabs.create({ url: where(t.url!, { beside: String(t.id) }), index: t.index + 1, windowId: w.id, active: true });', 'await c.tabs.update(t.id, { url: where(t.url!, { beside: String(t.id) }) });', 'what stands in it is there afterwards'],
  ['a question without an answer keeps the site shut', '../extension/src/ask.ts', 'await on(); })();', '})();', 'it stands in nobody'],
  ['Time says that only the phone can see it, beside an extension that counts', 'src/screens/track/time.tsx', "counts.value ? { sites:", "false ? { sites:", 'and gone from the extension'],
  ['a tab in the background counts', '../extension/src/browser.ts', '{ active: true, windowId: w.id }', '{ windowId: w.id }', 'only the active tab of the one in front'],
  ['a day that is in the records stays in the extension', '../../packages/phone/src/computer.ts', 'if (!ids.includes(d.id)) break;', 'break;', 'and gone from the extension'],
  ['after an empty folder no other account is offered', 'src/google-flow.ts', ': G.noRecords, other: true });', ': G.noRecords });', 'the wrong one of four accounts'],
  ['an invite given by hand is lost on the way to Google', 'src/invited.ts', "invited.value = code; await keep('invite', code); };", 'invited.value = code; };', 'an invite is given to the app by hand'],
  ['"Not now" to a leave for focus is asked about with the next focus', 'src/screens/day/focus-leave.tsx', "no(which); void look();", "asks.value = undefined;", 'is not asked about again, and the focus runs'],
  ["Android's page for the time in apps opens twice", 'src/phone.ts', "if (was) await askPhone('screen')", "await askPhone('screen')", 'where Android holds the setting back'],
  ['a phone that holds the leave back says nothing of how to go on', 'src/screens/day/focus-leave.tsx', 'tried.value = which;', '', 'where Android holds the setting back'],
  ['words nobody should be left alone with only open the app', 'src/phone.ts', 'send(o.words);', ';', 'are answered with the page of numbers'],
  ['the phone never hears that the focus is over', '../../packages/phone/src/join.ts', 'phone.focus?.set(focus ?? null)', '(focus ? phone.focus?.set(focus) : undefined)?', 'the first focus asks for the two leaves'],
  ['anything that is typed is an invite', 'src/screens/keys/google.tsx', 'if (!code) { await', 'if (false) { await', 'an invite is given to the app by hand'],
  ['Google\'s calendar is offered to everybody while the owner tries it', 'src/google-on.ts', 'head?.dataset.for === \'all\' || trying() ? given', 'head ? given', 'offered only in a browser that was opened for it'],
  ['the page that opens a try at Google keeps the right to speak to Google', 'src/google.ts', 'afresh(given ? { line: M.mayTry } : undefined); await', 'location.hash = \'#/reads\'; await', 'offered only in a browser that was opened for it'],
  ['an answer of Google\'s that nobody asked for is believed', 'src/google.ts', 'one(\'state\') !== asked.state', 'false', 'that nobody here asked for'],
  ['with Google as the way in the bar stands beside the one button', 'src/app.tsx', 'if (onlyGoogle && status.value?.start && status.value.sync === \'none\') return', 'if (false) return', 'one button, the page about privacy, and nothing else to press'],
  ['with Google as the way in another address opens the app to somebody who is not in', 'src/app.tsx', 'if (onlyGoogle && status.value?.start && status.value.sync', 'if (onlyGoogle && first && status.value?.sync', 'the same page at every address'],
  ['with Google as the way in an address still opens the pages from before', 'src/app.tsx', '...(onlyGoogle ? SHUT : [])', '', 'no address opens a way from before'],
  ['the days of one week stand under the name of another', 'src/screens/week/week.tsx', 'what?.old && stood.current', 'false && stood.current', 'while the next week is on its way'],
  ['a week further lets go of the arrow that was pressed', 'src/screens/week/week.tsx', '{ still: true, replace: true }', '{ replace: true }', 'back to any past week and forward again'],
  ['each week that is passed is a step of the back button', 'src/screens/week/week.tsx', '{ still: true, replace: true }', '{ still: true }', 'back to any past week and forward again'],
  ['Google is asked before it is said what will be read', 'src/parts/calendar-line.tsx', 'Asks.value = m.GoogleAsks;', 'void read(); void m;', 'on the week itself, on a phone'],
  ['a question to Google is good for ever', 'src/google.ts', '!(age >= 0 && age <= OLD)', 'false', 'good for one answer'],
  ['a question to Google is good twice', 'src/google.ts', ' sessionStorage.removeItem(ASKED); }', ' }', 'good for one answer'],
  ['a wider leave than the one asked for is taken', 'src/google.ts', 'one(\'scope\') !== LEAVE', '!one(\'scope\').includes(LEAVE)', 'another leave than the one'],
  ['the page keeps its right to speak to Google', 'src/google.ts', 'history.replaceState(null, \'\', `/${address(to)}`); location.reload();', 'location.hash = \'#/reads\';', 'the leave is nowhere'],
  ['the page that closes takes the words meant for the next one', 'src/google.ts', 'if (passing.value) return undefined; ', '', 'what is said waits for the next page'],
  ['the leave is kept beside the question', 'src/google.ts', '  return { how, leave: one(\'access_token\') };', '  sessionStorage.setItem(\'google-leave\', one(\'access_token\')); return { how, leave: one(\'access_token\') };', 'the leave is nowhere'],
  ['Google\'s calendar is offered where Google does not come back to', 'src/google-on.ts', 'at && at === location.origin ?', 'at ?', 'switched off, or at another address'],
  ['the worker that keeps the files answers where Google comes back', 'src/sw.ts', '  if (NEVER.includes(asked.replace(/\\/$/, \'\'))) return;\n  if (name === PAGE', '  if (NEVER.includes(asked) || name === PAGE', 'it leaves the address alone'],
  ['a leave that Google did not take back is said to be gone', 'src/google.ts', '  return false;\n}', '  return true;\n}', 'stopping takes everything out'],
  ['the page is empty until the engine has answered', 'src/app.tsx', 'else if (!stands.current.full ||', 'else if (key ||', 'no picture between them is empty'],
  ['the page of before can be pressed while it goes', 'src/parts/frame.tsx', " inert={is === 'leaving'}", '', 'no picture between them is empty'],
  ['a sealed number stands on when its page is left', 'src/app.tsx', ' || GOES.has(stands.current.at.to)', '', 'a page with keys on it goes at once'],
  ['whoever goes back while the next one comes gets the old page', 'src/app.tsx', 'n: opened.current.n + 1 };', 'n: keyOf(stands.current.at) === key ? stands.current.n : opened.current.n + 1 };', 'opened anew'],
  ['the old page stands for ever', 'src/app.tsx', 'const LONGEST = 1000;', 'const LONGEST = 60_000;', 'no reason to show the old one'],
  ['mail is offered at an address that Google does not come back to', 'src/google-on.ts', '!inApp && mailAt && hereToo ? mailId', '!inApp && mailAt ? mailId', 'at another address of ours'],
  ['a mailbox without a word from a bank is shown without help', 'src/screens/you/mail-row.tsx', '{r.missing && ', '{false && ', 'without a word from a bank'],
  ['the kept files answer at /m, and no mail can ever be read', 'src/sw.ts', "const SAME = ['./i', './link', './with'];", "const SAME = ['./i', './link', './with', './m'];", 'leaves the address of the mail alone'],
  ['the old address does not say where mail can be read', 'src/screens/you/you.tsx', '{v && elsewhere && ', '{v && false && ', 'at another address of ours'],
  ['a tick waits for the engine', 'src/parts/rows.tsx', "ask(to); const back", 'const back', 'before the engine has answered'],
  ['a tick the engine refused stays', 'src/parts/rows.tsx', '.then(back, back)', '.then(() => {}, back)', 'before the engine has answered'],
  ['a note is forgotten, and the page is silent about the sentence that stays', 'src/screens/notes/notes.tsx', 'if (d.too) still.value = { id: at.id, d }; else back();', 'back();', 'still stands: that is said'],
  ['a line is forgotten, and the page is silent about the sentence that stays', 'src/screens/you/known.tsx', 'if (d.too) still.value = { id: at.id, d }; else back();', 'back();', 'still stands: that is said'],
  ['a half-written sentence is not kept', 'src/say/draft.ts', 'return keep(HERE, text ?', 'return Promise.resolve(void text ?', 'half-written sentence'],
  ['an example nobody touched comes back as a half sentence', 'src/say/draft.ts', 'const own = half.own ?? half.text,', 'const own = half.text,', 'an example that was tapped'],
  ['a file that could hold a program is shown on our own page', 'src/save.ts', "'image/webp', 'image/gif']", "'image/webp', 'image/gif', 'image/svg+xml']", 'could hold a program'],
  ['nobody sees where a file lies', 'src/parts/file.tsx', '{(busy.value || of.where) &&', '{busy.value &&', 'says that it is on this device only'],
  ['a ring that cannot be read shows nothing, and the browser takes its leave back', 'src/sw.ts', "n.title || 'Vidura'", 'n.title!', 'a ring is shown as it was written'],
  ['the second ring of a tablet takes the place of the first without a sound', 'src/sw.ts', 'tag: n.tag, renotify: !stands', 'tag: n.tag', 'the second ring of a tablet is heard'],
  ['what the open page has rung is heard a second time', 'src/sw.ts', 'renotify: !stands', 'renotify: true', 'the second ring of a tablet is heard'],
  ['a tablet that rings an hour late says nothing of it', 'src/sw.ts', 'Date.now() > after && words', 'Date.now() > Infinity && words', 'the second ring of a tablet is heard'],
  ['a tap on a ring opens any address that stands in it', 'src/sw.ts', '&& to.startsWith(home.href) ? to', '? to', 'a ring is shown as it was written'],
  ['a button that cannot be followed here says nothing in the answer', 'src/screens/say/turn.tsx', '{buttons}{refused.line}</div>', '{buttons}</div>', 'only a newer Vidura knows'],
  ['a sent sentence is not put away', 'src/say/say.ts', '...(typed ? { typed } : {}) }, away = keep(waitingAs(s), s)', '...(typed ? { typed } : {}) }, away = Promise.resolve()', 'sent as the app closes'],
  ['nobody says that the connection is the reason', 'src/say/say.ts', 'line: none ? COPY.noConnection : COPY.notReadYet', 'line: COPY.notReadYet', 'the page says that this is why'],
  ['a sentence waits for ever though the connection is back', 'src/say/say.ts', 'toRead = none ? s : undefined; if', 'toRead = undefined; if', 'the page says that this is why'],
  ['one try is all, and the connection was not quite there', 'src/say/say.ts', 'tries < PAUSES.length)', 'tries < 0)', 'online before anything can be fetched'],
  ['words that somebody has changed are taken from the bar', 'src/say/say.ts', 'draft.value.trim() !== s.text || hearing.value', 'hearing.value', 'whoever has changed the words meanwhile'],
  ['the engine never hears what the phone allows', 'src/phone.ts', "void e.run({ do: 'ringing', ring }).catch(", 'void Promise.resolve(ring).catch(', 'the answer says so itself'],
  ['an answer with notifications off leads nowhere', 'src/screens/say/turn.tsx', '{t.ringsOff && <LetRing />}', '', 'the answer says so itself'],
  ['a sentence that is read again is not put away', 'src/say/say.ts', 'const away = keep(waitingAs(s), s); sent(away);', 'const away = Promise.resolve(); sent(away);', 'read again as the app closes'],
  ['kept words are not locked', 'src/keep.ts', "await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(now)))", 'new TextEncoder().encode(JSON.stringify(now)).buffer', 'cannot be read as text'],
  ['kept words are not locked', 'src/keep.ts', "await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(now)));", 'new TextEncoder().encode(JSON.stringify(now)).buffer;', 'cannot be read as text'],
  ['the sentence waits for its answer', 'src/say/say.ts', "  show({ id: s.id, said, at: status.value?.moment ?? '', state: 'reading', became: [] });\n", '', 'on the page at once'],
  ['what came of keeping a plan is not read', 'src/screens/say/ahead.tsx', 'box.current?.focus(); }', '{ } }', 'nothing is saved until'],
  ['a wrong number of hours is lost from sight', 'src/screens/say/ahead.tsx', 'if (!ok) field.current?.focus();', '', 'one tap opens the hours'],
  ['the bars of a day are read one by one', 'src/screens/say/ahead.tsx', '<span aria-hidden="true"><Bars bars={d.before} /></span>', '<span><Bars bars={d.before} /></span>', 'each day is one sentence'],
  ['an older state covers the answer', 'src/screens/say/turn.tsx', "(v?.said || v?.doubt) && v.state !== 'reading'", 'v?.said', ' Ask$'],
  ['a store that will not open is not said', 'src/app.tsx', 'failed.value || (trouble && !coming))', 'failed.value)', 'cannot be opened are said'],
  ['an address without its record is opened', 'src/routes.ts', 'else if (NEEDED.has(field)) return', 'else if (field === LEFT_OUT) return', 'leads nowhere'],
  ['the number to call is not written out', 'src/screens/say/turn.tsx', '{c.say ?? COPY.call(c.tel)}', '{c.name}', 'numbers to call'],
  ['a paper is answered with the wrong option', 'src/parts/paper.tsx', 'void pick(o.key)', 'void pick(asks.options[0].key)', 'waits in the bell'],
  ['the ground stops at the bar', 'src/look/parts.css', 'inset: 0 -100vw;', 'inset: 0;', 'on its side'],
  ['a page never gets its records', 'src/engine.ts', 'remember(key, out); draw({ key, out });', 'void out;', ' Said$'],
  ['the page waits for the first answer', 'src/main.tsx', "<App /></Safe>, document.getElementById('app')!);", "{null}</Safe>, document.getElementById('app')!); void import('./engine.ts').then((m) => m.engine).then((e) => new Promise((yes) => { e.status(yes); })).then(() => render(<App />, document.getElementById('app')!));", 'frame is drawn'],
  ['an example is sent by itself', 'src/say/say-bar.tsx', 'onClick={() => void offer(c)}', 'onClick={() => void offer(c).then(sendDraft)}', 'fills the bar'],
  ['the bar ignores the keyboard', 'src/say/keyboard.ts', "seen.addEventListener('resize', place);", '', 'exactly on the keyboard'],
  ['back opens a page at its top', 'src/router.ts', 'came.y ?? opening', 'opening', 'where it was left'],
  ['a ticked task leaves at once', 'src/screens/tasks/ticked.ts', 'ticked.has(row.id)', 'false', 'ticking, choosing'],
  ['nothing is kept for offline', 'src/sw.ts', 'if (name === PAGE || FILES.includes(name)) e.respondWith', 'if (!name) e.respondWith', 'no connection'],
  ['the page is kept under a name that is sent on', 'src/sw.ts', "const PAGE = './';", "const PAGE = './index.html';", 'no connection'],
  ['a newer version is never let in', 'src/sw.ts', "if (e.data === 'come in') void here.skipWaiting();", '', 'a new version'],
  ['an old window loses its files', 'src/sw.ts', "if (!(await here.clients.matchAll({ includeUncontrolled: true, type: 'window' })).length) await", 'await', 'too old for the records'],
  ['files for later come before the first screen', 'src/offline.ts', 'if (!failed.value && !status.value?.ready && !status.value?.trouble) return;', '', 'waits for its records'],
  ['the page does not ask for its fonts', 'vite.config.ts', 'tokens(), fonts(), ', 'tokens(), ', 'two fonts'],
  ['one part that will not go keeps the others', 'src/engine.ts', '.then((x) => x !== false, () => false)', '.then((x) => x !== false)', 'goes on to its end'],
  ['a way out that broke off says nothing', 'src/screens/say/turn.tsx', 'catch { d = { ok: false }; said.value = COPY.notFinished; }', 'catch { d = { ok: false }; }', 'breaks off says so'],
  ['grey words are too faint', '../../docs/design/tokens.json', '"ink2": "#5B6168"', '"ink2": "#9AA0A6"', ' Main$'],
  ['a heading level is skipped', 'src/screens/say/turn.tsx', 'futures={futures} level={2}', 'futures={futures} level={3}', ' Ask$'],
  ['words run into their neighbour', 'src/look/screens.css', '.what-now .lead { min-width: 62px; }', '.what-now .lead { min-width: 0; width: 30px; }', 'WhatNow'],
  ['half a line of a name is drawn in the timetable', 'src/look/screens.css', 'max-height: max(1lh, round(down, var(--tall) - 10px, 1lh)); overflow: hidden; text-overflow: ellipsis; }', '-webkit-line-clamp: none; display: block; }', ' Week$'],
  ['a row is wider than the page', 'src/look/screens.css', '.placed .lead { min-width: 50px; }', '.placed .lead { min-width: 420px; }', 'PlanWeek'],
  ['the page loads a script from elsewhere', 'src/main.tsx', 'keepFiles();', "keepFiles(); document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'https://example.com/a.css' }));", ' Main$'],
  ['letting go of a block opens it', 'src/parts/lift.ts', "window.addEventListener('click', swallow, true);", '', 'moved by dragging', 'chromium-laptop'],
  // the frame of every page
  ['a fact names the window', 'src/screens/you/known.tsx', "<Page ready={!!v}>\n      <BackBar />\n      {v && (", "<Page ready={!!v} date={v?.text}>\n      <BackBar />\n      {v && (", 'only ever called by fixed words'],
  ['the day beside it names the window', 'src/parts/frame.tsx', "if (!own || own.closest('.day-side')) return;", 'if (!own) return;', 'called after the right side', 'chromium-laptop'],
  ['a form stays open under the next record', 'src/app.tsx', "'beside the week' : 'id' in at ?", "'beside the week' : false ?", 'closes with its note'],
  ['turning the phone begins the page again', 'src/app.tsx', '<main key="main">', "<main key={laptop ? 'wide' : 'main'}>", 'stays when the phone is turned'],
  ['back forgets which link was opened', 'src/router.ts', 'if (!how.replace) links.set(', 'if (how.replace) links.set(', 'finds the link that was opened'],
  ['a day left at its top opens at now', 'src/router.ts', 'came.y ?? opening', 'came.y || opening', 'found at its top'],
  ['the grown bar covers the end of the page', 'src/say/say-bar.tsx', "seen.observe(e, { box: 'border-box' });", '', 'however tall the bar grows'],
  ['the open sheet makes the page longer', 'src/say/say-bar.tsx', "if (!e.classList.contains('open')) ", '', 'does not grow while the sheet'],
  ['a field stays behind the bar', 'src/say/keyboard.ts', 'if (came) document', 'if (!up) document', 'stands above the bar when'],
  ['the initial leaves a narrow page', 'src/look/parts.css', 'column-gap: clamp(8px, calc((100vw - 300px) / 4), 22px); }', 'column-gap: 22px; } .words { flex-wrap: nowrap !important; }', 'at 320 px and text at 100%'],
  ['a day opens only from its name', 'src/look/screens.css', 'position: absolute; inset: 0; z-index: 1; }   /* the whole', 'position: absolute; inset: 0; }   /* the whole', 'tap anywhere on a day'],
  ['a press is not shown', 'src/look/parts.css', ':is(a[href], button, summary):active:not(.scrim),', '', 'can be pressed shows it'],
  ['the sealing button has no words to see', 'src/look/screens.css', '.to-lock .button { color: var(--ink); }', '', ' SealedTyped$'],
  ['a group head lies over the tick above it', 'src/look/screens.css', '.groups > section + section { margin-top: 14px; }', '.groups > section + section { margin-top: 6px; }', ' Tasks$'],
  ['the name of a target leaves its card', 'src/look/track.css', 'max(46%, 168px)', '46%', ' HomeGoal$', 'chromium-narrow'],
  ['under a finger the dimmed page can be pressed behind the examples', 'src/app.tsx', ' inert={faded} ', ' ', ' Say$'],
  ['Tab does not get past the say bar', 'src/app.tsx', 'byKeys.value = true', 'byKeys.value = false', 'Tab leads from the say bar', 'chromium-laptop'],
  ['the examples stay open over the page somebody went on to', 'src/app.tsx', "if (open) uncover();", '', 'going on by Tab closes', 'chromium-laptop'],
  ['on a phone the dimmed page can be touched behind the examples', 'src/app.tsx', 'inert={faded} ', '', ' Say$'],
  ['the Undo of one week stands under another', 'src/screens/week/week.tsx', '<Movable key={v.days[0].day} v={v}', '<Movable v={v}', 'gone when another week is opened', 'chromium-laptop'],
  ['the list of the week is wider than a small phone', 'src/look/screens.css', "[data-text='large'] .week-list .time { white-space: normal; }", '', 'text at 200% on a small phone'],
  ['a name in the week is cut through the middle of a line', 'src/look/screens.css', 'max-height: max(1lh, round(down, var(--tall) - 10px, 1lh)); overflow: hidden; text-overflow: ellipsis; }', '-webkit-line-clamp: none; display: block; }', 'names in the week are whole lines'],
  ['what was left for now has no Undo', 'src/screens/say/turn.tsx', '{chosen.value && <Card', '{chosen.value && !chosen.value && <Card', 'leaving what did not fit'],
  ['the name of a target is cut by its lane', 'src/parts/drawing.tsx', 'setTight(own.left < box.left + 2 || own.right > box.right - 2)', 'setTight(false)', 'every lane stands under its own goal, inside the page: 3 and 2 and 1', 'chromium-laptop'],
  ['a daily thing has a cut name on a phone', 'src/parts/timetable.tsx', 'p.block.daily && !wide.value', 'false', 'what is there every day steps back'],
  ['the short night does not say how short', 'src/parts/blocks.ts', 'NIGHT_LINE = 35', 'NIGHT_LINE = 60', 'says how long it was'],
  ['what is there every day stands out in the week', 'src/parts/timetable.tsx', "${b.daily ? ' daily' : ''}", '', 'what is there every day steps back'],
  ['on a laptop the morning after stands on the page twice', 'src/screens/day/day.tsx', 'const shown = wide.value && night.next', 'const shown = !wide.value && night.next', 'how a day closed is told once', 'chromium-laptop'],
  ['a small line on a laptop stands apart from the words above it', 'src/look/wide.css', '.laptop .foot { padding-left: 4px; }', '.laptop .foot { padding-left: 16px; }', 'small lines begin where', 'chromium-laptop'],
  ["Vidura's line touches the card under it", 'src/look/wide.css', '.laptop .back-bar ~ .line { padding-bottom: 10px; }', '', 'small lines begin where', 'chromium-laptop'],
  ['an empty day flashes by before Hello', 'src/engine.ts', 'computed(() => been.value || failed.value', 'computed(() => true || failed.value', 'nothing of the app is shown before it is known'],
  ["the store's program is asked for once", '../../packages/engine/src/browser.ts', 'pauses = [500, 2000]', 'pauses: number[] = []', 'does not come twice'],
  ["nobody says that the store's program did not come", '../../packages/engine/src/worker.ts', "page.say(nothingYet(start, { trouble: 'broken' })); throw e;", 'throw e;', 'does not come at all'],
  ['whoever has been here waits for the records before anything is drawn', 'src/engine.ts', 'if (yes) been.value = true;', 'void yes;', 'the page is there at once for somebody who has begun'],
  ['the bar is called something else than it shows', 'src/say/say-bar.tsx', 'aria-label={hint === COPY.ask ? hint : `${hint}. ${COPY.ask}`}', 'aria-label={COPY.ask}', 'whatever shows words is called by them'],
  ['a link is too low for a finger', 'src/look/parts.css', 'a.from, .care .number {', 'a.from {', ' Care$'],
  // Notes, You and the page about privacy
  ['a tag moves nothing', 'src/parts/tags.tsx', "run({ do: 'tag', id, name, on: to })", "run({ do: 'tag', id, name, on: true })", 'tags in any words'],
  ['what is taken off the bell has no way back', 'src/screens/bell/bell.tsx', 'gone.value = [{ change: d.change, title }, ...gone.value]; ', '', 'taken off the bell'],
  ['a task of a day that is over cannot be moved', 'src/parts/timetable.tsx', " || (b.kind === 'unmarked' && !b.dose)", '', 'from a day that is over', 'chromium-laptop'],
  ['a file on a note lies loose', 'src/say/hand.ts', '...(here ? { here } : {})', '...(here ? {} : { here })', 'stands on that note'],
  ['forgetting does not ask', 'src/parts/words.tsx', 'onClick={() => { setAsking(true); opened(); }}', 'onClick={() => void onYes()}', 'changed and forgotten'],
  ['the last button hides under a high bar', 'src/say/say-bar.tsx', "if (!e.classList.contains('open')) root", "if (!e) root", ' NoteForget$', 'chromium-large'],
  ['a corrected line is lost from view', 'src/screens/you/known.tsx', "if (d.go) go(d.go, { replace: true });", '', 'corrected on its page'],
  ['a line cannot be left out', 'src/screens/you/you.tsx', "{ do: 'wrong', answer, id: row.id, how }", "{ do: 'wrong', answer, id: answer, how }", 'left out of the next answer'],
  ['a sentence to try is sent', 'src/screens/say/turn.tsx', 'onClick={() => void offer(s)}', 'onClick={() => { void offer(s); go({ to: \'today\' }); }}', 'never sends it'],
  ['the page keeps the words that were forgotten', 'src/engine.ts', "emptied.value = line;", '', 'Forget everything'],
  ['good records that a mistake of ours keeps shut can be forgotten', 'src/app.tsx', '!!status.value?.ready && (why', 'true && (why', 'are never offered to be forgotten'],
  ['a view that fails leaves an empty page', 'src/engine.ts', '() => { breaks(part); }', '() => {}', 'says so when a view fails in the engine'],
  ['a page that fails takes everything with it, or nobody is told', 'src/parts/cannot-show.tsx', 'caught(e); breaks(this.part);', 'caught(e);', 'says so when a page fails while it is drawn'],
  ['"Try again" brings the broken version again', 'src/offline.ts', 'if (await loadNewest().catch(() => false)) return;', '', 'says so when the engine fails while it opens'],
  ['a mistake that keeps the records shut leaves no trace', '../../packages/engine/src/client.ts', "if (m.k === 'mistake') mistake(m.what);", '', 'says so when the engine fails while it opens'],
  ['a word of somebody stands in the trace of a mistake', '../../packages/engine/src/fault.ts', '.test(e.name) ? e.name :', ".test(e.name) ? e.message.split(' ').at(-1) :", 'says so when the engine fails while it opens'],
  ['a mistake of the page never reaches the records', 'src/mistakes.ts', "await e.run({ do: 'mistake', at, made, what })", 'await Promise.resolve()', 'says so when a page fails while it is drawn'],
  ['another window keeps the words that were forgotten', 'src/start.ts', 'at === null ? forgetting : undefined', 'undefined', 'every other one lets go'],
  ['the engine waits until the page has been read', 'src/early.ts', "try { first = make(); first.addEventListener('error', lost); } catch", 'try { void lost; } catch', 'on its way while the page'],
  ['a thread that did not load is handed over in silence', 'src/early.ts', "first.addEventListener('error', lost);", '', 'asked for once more'],
  ['the engine waits for ever for an SQLite that the page could not make ready', 'src/early.ts', "() => { w.postMessage({ k: 'sqlite' }); }", '() => {}', 'the thread fetches it itself'],
  ['every opening pays for the reader of PDFs', '../../packages/engine/src/worker.ts', "import { everyMinute } from './minute.ts';", "import { everyMinute } from './minute.ts'; void import('pdfjs-dist/legacy/build/pdf.mjs');", 'reader of PDFs is fetched when'],
  ['gone is said while the key is still there', '../../packages/engine/src/worker.ts', 'const yes = await wiping(kept, line);', 'gone(true); const yes = await wiping(kept, line);', 'all is gone when it is gone'],
  ['the page about the early version is not there', 'vite.config.ts', "'early.html', ", '', 'the page that says early version'],
  ['what somebody types about a mistake lands in the bar below', 'src/screens/you/makers.tsx', "x.querySelector('textarea')?.focus({ preventScroll: true });", '', 'tell us what went wrong'],
  ['beside a hard moment stands a line about our mistakes', 'src/screens/say/turn.tsx', '{!care && !t.apart && !asksLeave && t.state', '{t.state', 'tell us what went wrong'],
  ['the privacy page is not there', 'vite.config.ts', "'privacy.html', ", '', 'without any script|privacy page'],
  ['the privacy page is not kept for offline', 'tools/kept.ts', ", 'privacy', 'early'].sort()", ", 'early'].sort()", 'no connection'],
  ['days without data are not named', 'src/parts/drawing.tsx', '{d.gaps?.map((g) => <span key={g.from} class="no-data"', '{[].map((g) => <span key={g.from} class="no-data"', 'not measured are named'],
  ['lanes are laid after the goals and not under them', 'src/look/track.css', 'grid-auto-flow: column dense;', 'grid-auto-flow: column;', 'stands under its own goal'],
  ['a name lies on the line of now', 'src/parts/drawing.tsx', 'm.ahead && m.x > d.now + 0.03', 'm.ahead', 'lies on another: Money'],
  ['December stands under October', 'src/look/track.css', '.weeks p span:not(:first-child, :last-child) { display: none; }', '', 'months of a drawing', 'chromium-large'],
  ['a month lies on Now', 'src/parts/drawing.tsx', 'top + high > line - high - 2', 'false', 'months beside a line'],
  ['two months lie on each other', 'src/parts/drawing.tsx', 'top + high > next', 'false', 'the later one is named'],
  ['with large text six lanes stay as narrow as on a usual phone', 'src/look/track.css', '.lane-row, .lane-row:has(> .lane:nth-of-type(5)) { grid-auto-columns: minmax(84%, 1fr); }', '.lane-row { grid-auto-columns: minmax(84%, 1fr); }', 'six lines with long names', 'chromium-large'],
  ['a long word leaves its lane', 'src/look/track.css', 'min-width: 0; overflow-wrap: break-word; }', '}', 'six lines with long names', 'chromium-light'],
  ['the arrow says Track for Money', 'src/parts/frame.tsx', '? PAGES[p.page] : NAMES[p.to]', '? NAMES.track : NAMES[p.to]', 'arrow names'],
  ['notes beside a line lie on each other', 'src/parts/drawing.tsx', 'for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + high[i - 1]);', 'for (const [i, m] of d.marks.entries()) out[i] = m.x * tall - 8;', 'lies on another'],
  ['a payment is sorted as something else', 'src/screens/track/records.tsx', 'void sort(o.key)', 'void sort(row.asks!.options[0].key)', 'answer sorts it'],
  ['an example is sent from an empty page', 'src/screens/track/index.tsx', 'onClick={() => void offer(x)}', 'onClick={() => { location.hash = `#/turn/${x}`; }}', 'only fills the say bar'],
  ['the fund that gives way cannot be moved', 'src/screens/track/index.tsx', 'set: { givesWay: true }', 'set: {}', 'saves for something each month'],
  ['the old fund is read aloud after it was moved', 'src/screens/track/index.tsx', 'if (d.line) announce(d.line); } };\n  return (\n    <section class="gutter giving">', 'announce(g.text); } };\n  return (\n    <section class="gutter giving">', 'saves for something each month'],
  ['the answer to a step has no Undo', 'src/screens/track/index.tsx', '<section class="card step"><p>{did.value.line}</p>{did.value.change && <Undo', '<section class="card step"><p>{did.value.line}</p>{false && <Undo', 'answer to a step'],
  ['a file is not read', 'src/say/hand.ts', "type, bytes: new Uint8Array(await f.arrayBuffer())", "type, bytes: new Uint8Array(3)", 'chosen is read here'],
  ['a question about a paper is lost on the way', 'src/say/hand.ts', "handed.value.filter((h) => !h.done || h.done.asks); };", 'handed.value.filter((h) => !h.done); };', 'leaves a question open'],
  ['a dropped file takes the page away', 'src/say/hand.ts', "    e.preventDefault();\n    hand(", '    hand(', 'picture that is dropped'],
  ['any kind of file is taken', 'src/say/hand.ts', "!type.startsWith('image/')", 'false', 'picture that is dropped'],
  ['large text is not large', 'e2e/screens.ts', "document.documentElement.style.fontSize = '200%'", "document.documentElement.style.fontSize = '100%'", ' Main$', 'chromium-large'],
  // Words that get lost, and answers that are not given
  ['heard words take the place of the draft', 'src/say/draft.ts', 'void set(under(mine.before, h.words))', 'void set(h.words)', 'under half a sentence, and the last words'],
  ['shared words take the place of the draft', 'src/say/draft.ts', 'return set(under(before, words), undefined,', 'return set(words, undefined,', 'under half a sentence, and the last words'],
  ['what is heard is written over what was typed', 'src/say/draft.ts', 'export function write(text: string) {\n  deaf();', 'export function write(text: string) {', 'not written over by what is heard'],
  ['Enter does not wait for the last words', 'src/say/say.ts', 'if (hearing.value) void heardOut()', 'if (hearing.value && !here) void heardOut()', 'under half a sentence, and the last words'],
  ['a word is lost in some order', 'src/say/draft.ts', "return keep(HERE, text ? { text, at: Date.now(),", "return keep(HERE, text && !text.includes('\\n') ? { text, at: Date.now(),", 'in whatever order'],
  ['the bar is let go of only when the page is painted', 'src/say/say-bar.tsx', 'useEffect(() => effect(() => { if (!over.value && !wide.peek()) area.current?.blur(); }), []);', 'useEffect(() => { if (!over.value && !wide.value) area.current?.blur(); }, [over.value]);', 'pressed as the page changes'],
  ['a sheet that closes takes the bar from whoever pressed it again', 'src/router.ts', 'if (again && samePage) lay();', 'void again;', 'pressed as its sheet closes'],
  ['every question fetches the vault', 'src/screens/say/turn.tsx', "useLock(false, !!t.doubt || q.options.some((o) => o.key === 'seal'))", 'useLock()', 'fetches no cryptography'],
  ['a page that goes by itself takes the bar with it', 'src/screens/say/turn.tsx', "{ replace: true, stay: bar.held() }); }); }, [v]);", "{ replace: true }); }); }, [v]);", 'does not take the bar out of'],
  ['a sentence sent while the history follows has the address of the day', 'src/router.ts', 'if (follows.length) {\n    const next', 'if (follows.length > 9) {\n    const next', 'Enter in the very moment'],
  ['a bar let go of while the history follows goes back one page too many', 'src/router.ts', 'if (follows.length) over.value = false; else ', '', 'let go of in that very moment'],
  ['a second tap beside the sheet leaves the page', 'src/router.ts', 'if (over.value && !closing) {', 'if (over.value) {', 'closing the sheet twice'],
  ['a sentence that leaves late takes the bar from the next one', 'src/say/say.ts', 'if (all) sendNow(here, bar.held());', 'if (all) sendNow(here);', 'next sentence that is begun'],
  ['an answer takes the bar from whoever writes', 'src/say/say.ts', '{ replace: true, stay: bar.held() }', '{ replace: true }', 'answer that opens a page'],
  ['the bar changes its height inside its own measuring', 'src/say/say-bar.tsx', 'requestAnimationFrame(() => { if (area.current) fit(); });', 'fit();', 'turning the phone with a long sentence'],
  ['the caret is moved a frame later', 'src/say/say-bar.tsx', 'b.setSelectionRange(b.value.length, b.value.length); }', 'requestAnimationFrame(() => b.setSelectionRange(b.value.length, b.value.length)); }', 'not moved again under the hand'],
  ['a goal and its only line say one name twice', 'src/screens/track/index.tsx', 'named={g.cards.length === 1 && g.name === k.name}', '', '"Add a goal" asks for a goal'],
  ['an empty lane on Track has a dot', 'src/parts/drawing.tsx', '{here && <i class="dot" style={at(down(here))} />}', '<i class="dot" style={at(down(here ?? { x: 0.5, y: 0.5 }))} />', 'from the first day every page'],
  ['no figure is taken for an answer', 'src/screens/track/track-ask.tsx', "return sum && word !== undefined ?", "return word !== undefined ?", 'one tap, one question'],
  ['examples stack', 'src/say/draft.ts', 'const before = example ?? draft.value;', 'const before = draft.value;', 'an example goes under'],
  ['a button of its own empties the bar', 'src/say/say.ts', 'if (draft.value.trim() === said) sent(away);', 'sent(away);', 'an example goes under'],
  ['the Enter that accepts a word sends', 'src/say/say-bar.tsx', '!e.isComposing && e.keyCode !== 229', '!e.isComposing', 'the Enter that accepts'],
  ['an answer is not told to a screen reader', 'src/screens/say/turn.tsx', "if (t?.line && t.state !== 'reading') announce(t.line);", 'void t;', 'told to a screen reader once: something filed'],
  ['an answer is told again with every look at it', 'src/screens/say/turn.tsx', "announce(t.line); }, [t?.line]);", "announce(t.line); }, [t]);", 'told to a screen reader once'],
  ['a source that gives nothing is called on', 'src/screens/you/you.tsx', "const on = how ? how.is === 'on' || (how.is === 'empty' && r.came) : r.came;", 'const on = r.on;', 'allows it and hands nothing over'],
  ['a refusal of the phone is told as nothing there', 'src/phone.ts', "any('refused') ? 'refused' : ", '', 'allows it and hands nothing over'],
  ['whoever comes back from the settings sees the old state', 'src/screens/you/you.tsx', "document.addEventListener('visibilitychange', seen);", '', 'comes back from the settings'],
  ['a language the phone cannot hear looks as if it could', 'src/screens/you/speaks.tsx', "knows(could, t) ? busy.value ? S.fetching : S.could : S.not", "knows(could, t) ? busy.value ? S.fetching : S.could : S.heard", 'cannot hear is said to be one'],
  ['nobody is told that their language is not heard', 'src/screens/you/speaks.tsx', 'S.cannot(named)', "''", 'reads before the list that it is not heard'],
  ['another language is listened for before anybody chose it', 'src/say/say-bar.tsx', "ears.value = who; tell('other');", 'ears.value = who; void listenInstead();', 'it says so, listens for English when that is chosen'],
  ['the keyboard was chosen, and it asks again', 'src/say/say-bar.tsx', 'void keep(KEYBOARD, ears.value!.deaf); useKeyboard();', '', 'from then on the tap itself does'],
  ['a language is fetched without being asked for', 'src/screens/you/speaks.tsx', 'await (await phone).speech.speaks(all); await look();', 'await (await phone).speech.speaks(all); await (await phone).speech.fetch(); await look();', 'fetched only when they ask'],
  ['the keyboard’s Send does nothing over an underlined word', 'src/say/say-bar.tsx', 'e.keyCode === 13 || ', '', 'the last word is still underlined'],
  ['a sentence handed over twice stays to be sent again', 'src/say/draft.ts', 'if (left !== undefined && (left || !byHand)) void set(left);', '', 'not left to be sent twice'],
  ['the end that comes late is lost', 'src/say/draft.ts', "words.slice(first.length).join(' ')", "''", 'stays in the bar by itself'],
  ['a figure cut short is taken for the same', 'src/say/draft.ts', 'plain(w) === plain(words[i])', 'plain(words[i]).startsWith(plain(w))', 'cut short by the send'],
  ['a second one, said later, is taken out', 'src/say/draft.ts', 'const LATE = 2000;', 'const LATE = 20_000;', 'also when it is handed over whole'],
  ['a rewrite is lost with its page', 'src/rewrites.ts', 'put(r); void keep(mine(of), r);', 'void r;', 'being rewritten is there'],
  ['a rewrite is not in the drawer', 'src/rewrites.ts', 'put(r); void keep(mine(of), r);', 'put(r);', 'being rewritten is there'],
  ['a newer note is not shown', 'src/parts/rewrite.tsx', 'newer = words !== from.was && words !== from.text', 'newer = false', 'never saves over a newer note'],
  ['a rewrite outlives its note', 'src/rewrites.ts', 'if (there) seen = true; else if (seen || !cleared) leave(of, true);', '', 'never saves over a newer note'],
  ['a tablet stands as "not marked", and nothing on the Day page can mark it', 'src/parts/rows.tsx', '{marks && marking(row) && <Mark row={row} />}', '', 'marked the next morning on the Day page'],
  ['the way back from "Stop this" is hidden when today was done', 'src/screens/tasks/tasks.tsx', '(!v.done || v.stop || did.value.change) &&', '(!v.done || v.stop) &&', 'marked the next morning on the Day page'],
  ['a mark on the Day page loses the focus', 'src/parts/rows.tsx', "?.focus({ preventScroll: true }); });", '; });', 'marked the next morning on the Day page'],
  ['an unchanged note is sent to be saved', 'src/parts/rewrite.tsx', 'if (text.trim() === words.trim()) { end(); return; }', '', 'without a change closes'],
  ['a refusal is only spoken', 'src/parts/words.tsx', '{why}</p> : null', '{why && null}</p> : null', 'said where it was pressed'],
  ['a refused Undo says nothing', 'src/parts/words.tsx', 'if (!d.ok) { refused.told(d); return; }', 'if (!d.ok) return;', 'an Undo that is refused'],
  ['Undo leaves an empty line', 'src/parts/words.tsx', 'd.line ?? COPY.undone', "d.line ?? ''", 'Not today stays'],
  ['Not today leaves the page', 'src/screens/tasks/tasks.tsx', 'say(said); }', 'back(); }', 'Not today stays'],
  ['only quarter hours', 'src/screens/tasks/tasks.tsx', 'name="time" type="time"', 'name="time" type="time" step={900}', '17:40'],
  ['focus is lost when something opens', 'src/parts/words.tsx', '    to?.focus();\n', '', 'takes the place of its button'],
  ['a failed copy is not said', 'src/save.ts', 'catch { return false; }', 'catch { return true; }', 'a copy that did not happen'],
  ['the digits come in silence', 'src/screens/keys/link.tsx', 'if (d.digits) announce(', 'if (!d) announce(', 'six digits are said'],
  ['a refused key is not tied to its field', 'src/parts/words.tsx', 'aria-invalid={wrong ? true : undefined}', '', 'told at its field'],
  ['the button to come in moves under the finger', 'src/screens/keys/link.tsx', ': passkeys.value !== undefined && (', ': (', 'before everything is in its place'],
  ['the same sentence sent again by hand is thrown away', 'src/say/draft.ts', '(left || !byHand)', '(left || true)', 'sends the same sentence again means it'],
  ['the caret comes only when the microphone has answered', 'src/say/say-bar.tsx', "if (cannotHear()) tell('none');", '', 'the tap itself puts the caret'],
  ['whose the other microphone is, is not said', 'src/say/say-bar.tsx', 'maker.value = what ===', 'maker.value = false && what ===', 'the tap itself puts the caret'],
  ['all windows share one place for a half sentence', 'src/say/draft.ts', 'HERE = mine(DRAFT)', 'HERE = DRAFT', 'half a sentence in one window outlives'],
  ['words from a closed window are in two places for a moment', 'src/keep.ts', 'if (await take(value, name) === false) await keep(name, undefined);', "await take(value, ''); await keep(name, undefined);", 'half a sentence that is taken over'],
  ['words that could not be read are said to be back before they are', 'src/say/say.ts', 'await putBack({ text: s.text, at: s.at }, waitingAs(s)).catch(() => {});', '', 'when the rules do not load'],
  ['a page that comes in place of another does not wait for its words', 'src/keep.ts', 'open.filter((id) => alone || last.includes(id) || !there.includes(id))', '[]', 'however long that one takes'],
  ['a slow start takes a window that has ended for an open one', 'src/keep.ts', 'alone || last.includes(id) || !there.includes(id)', 'last.includes(id)', 'a start so slow'],
  ['the last words of the page before are not looked for', 'src/keep.ts', '(await names()).map(of), ...last]', '(await names()).map(of)]', 'that the page before writes late'],
  ['a window takes the words of one that is open', 'src/keep.ts', 'if (!id || !locks) {', 'if (id || !locks) {', 'keeps its half sentence to itself'],
  ['of two rewrites only the newer one is kept', 'src/rewrites.ts', '...(next ? [alone(next)] : [])', '', 'two rewrites of one note'],
  ['what is typed while Save is at work is lost', 'src/parts/rewrite.tsx', 'if (since.trim() === text.trim() || waiting(of) !== turn) {', 'if (since) {', 'letters typed into a note while Save'],
  ['an answer that is looked at again is the newest change', 'src/say/say.ts', '  answers.value = all;\n', '  answers.value = all; if (t.change) act()(t.change);\n', 'goes back to an older answer', 'chromium-laptop'],
  ['a tick swallows Ctrl+Z', 'src/keys.ts', 'input:not([type=checkbox], [type=radio])', 'input', 'what it took back, until'],
  ['what was taken back is only spoken', 'src/app.tsx', '{tookBack.value && !first &&', '{false &&', 'what it took back, until'],
  // the first minute
  ['a new person meets an empty day', 'src/app.tsx', 'first ? <Safe key="first">', 'first && !first ? <Safe key="first">', 'from nothing to a first thing'],
  ['the first page does not say that nothing goes to an AI before a yes', 'src/screens/first/first.tsx', '{COPY.story.asks} <a', '<a', 'from nothing to a first thing'],
  ['an example files itself in the first minute', 'src/screens/first/first.tsx', 'onClick={() => void offer(c)}', "onClick={() => void import('../../say/say.ts').then((m) => m.send(c))}", 'from nothing to a first thing'],
  ['a name is taken for a sentence', 'src/say/say.ts', "if (!said || beginning.value !== 'hello')", "if (said || beginning.value !== 'hello')", 'a name is typed'],
  ['nobody is told who would read it', 'src/parts/leave.tsx', '{w.who} <To', '<To', 'the day of Shanta'],
  ['the page that stays has no number to tap', 'src/screens/say/turn.tsx', '<ul role="list">{care.calls.map(', '<ul role="list">{care.calls.slice(9).map(', 'whoever takes up the phone afterwards'],
  ['somebody who comes back finds the care page', 'src/say/say.ts', "void run({ do: 'putAway', turn: id }).catch(() => {});", '', 'whoever takes up the phone afterwards'],
  ['the page keeps its last drawing in memory', 'src/engine.ts', 'if ((out as { apart?: true } | undefined)?.apart) return;', '', 'whoever takes up the phone afterwards'],
  ['the way back from the care page leads to where it was said', 'src/screens/say/turn.tsx', '<BackBar right={t?.at} home={apart} />', '<BackBar right={t?.at} />', 'whoever takes up the phone afterwards'],
  ['the care page stands in the picture among the recent apps', 'src/screens/say/turn.tsx', 'if (apart && away.value)', 'if (apart && false)', 'put away while it is open'],
  ['nobody is asked before words may go', 'src/screens/say/turn.tsx', "status.value?.model === 'ask' && !!t.mayGo", "status.value?.model === 'no' && !!t.mayGo", 'stands under the first sentence'],
  ['a no is smaller than a yes', 'src/parts/leave.tsx', '<Button small onClick={() => void answer(false)}>', '<Button look="text" onClick={() => void answer(false)}>', 'stands under the first sentence'],
  ['the no goes out of sight where the text is large', 'src/look/first.css', '.may-go { position: sticky;', '.may-go { position: static;', 'in sight at 390 by 780'],
  ['somebody says yes to a question they cannot see', 'src/parts/leave.tsx', '<p>{w.ask}</p>\n        <Pair>', '<Pair>', 'in sight at 320 by 568'],
  ['a no leads nowhere', 'src/screens/say/turn.tsx', "{t.unread === 'held' && t.state === 'kept' && !t.noTask && t.alone?.task && <div", '{false && <div', 'stands under the first sentence'],
  ['every browser is offered an icon', 'src/phone.ts', 'n.standalone === false && (', '!n.standalone || (', 'no other browser is offered'],
  ['every sentence counts as spoken', 'src/say/draft.ts', 'if (heard) spoke();', 'spoke();', 'typed ones do not count'],
  ['an offer is not remembered', 'src/parts/offer.tsx', "void note({ do: 'offered', key: o.key, how, ...(turn ? { turn } : {}) }); };", 'void how; };', 'on an iPhone in Safari'],
  ['the answer to an offer is read aloud twice', 'src/parts/offer.tsx', '<p>{answered.value === COPY', '<p role="status">{answered.value === COPY', 'on an iPhone in Safari'],
  ['a window that keeps nothing says that its records are locked', 'src/screens/first/first.tsx', 'status.value?.forgets ? COPY.forgets : COPY.story.locked', 'COPY.story.locked', 'in a window that keeps nothing the first page'],
  ['for adults stands under every answer', 'src/screens/you/makers.tsx', 'mine && at.value === turn ?', 'mine && at.value ?', 'without an invite: for adults'],
  ['for adults stands beside a hard moment', 'src/screens/say/turn.tsx', "{!care && !t.apart && !asksLeave && t.state", '{t.state', 'without an invite: for adults'],
  ['an invite is used up before the yes', 'src/invited.ts', "askingInvite.value = true; void keep('invite', code); }", "askingInvite.value = true; void keep('invite', code); void use(code); }", 'an invite is not used before the yes'],
  ['"Not now" throws the invite away', 'src/invited.ts', "askingInvite.value = true; void keep('invite', code); }", "askingInvite.value = true; }", 'an invite is not used before the yes'],
  ['the page of an invite stands over the answer to a hard sentence', 'src/invited.ts', 'at = now; askingInvite.value = false;', 'at = now;', 'a sentence said while an invite waits'],
  ['the engine waits for the page, because two files have one name', 'vite.config.ts', "!!f.facadeModuleId?.endsWith('/src/early.ts')", "f.isEntry && f.name === 'early' && !f.facadeModuleId?.endsWith('/src/early.ts')", 'the engine is on its way while the page'],

  // These need the server too. They run in the workflow's job "world".
  // Every change of the box leaks, not only the first: that one may be from before the sentence, and then no word has left.
  ['words leave beside the locked box, as text', '../../packages/sync/src/sync.ts', "return this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain); }", "const locked = this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain), more = new Uint8Array(b.changes.flatMap((c) => [...c])), all = new Uint8Array(locked.length + more.length); all.set(locked); all.set(more, locked.length); return all; }", 'keeps what is said only locked', 'world'],
  ['words leave beside the locked box, as base64', '../../packages/sync/src/sync.ts', "return this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain); }", "const locked = this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain), more = new TextEncoder().encode(btoa(String.fromCharCode(...b.changes.flatMap((c) => [...c])))), all = new Uint8Array(locked.length + more.length); all.set(locked); all.set(more, locked.length); return all; }", 'keeps what is said only locked', 'world'],
  ['words leave squeezed and not locked', '../../packages/sync/src/sync.ts', "return this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain); }", "const locked = this.#account.lock.seal({ at: 'box', dev: this.#meta.dev, n }, plain), more = plain, all = new Uint8Array(locked.length + more.length); all.set(locked); all.set(more, locked.length); return all; }", 'keeps what is said only locked', 'world'],
  ['the link to a group stays in the address', 'src/arrival.ts', "at[1] === 'with' ? '#/join'", "at[1] === 'with' ? `#/join/${secret}`", 'somebody comes in by the link and the same six digits', 'world'],
  ['a link is good after the page of the invite was left', 'src/screens/groups/groups.tsx', "return () => { here.current = false; link.value = ''; void step({ step: 'stop' }); }; }, []);\n  const send", "return () => { here.current = false; link.value = ''; }; }, []);\n  const send", 'takes the link back', 'world'],
  ['an answer does not say from which group it is', 'src/screens/say/turn.tsx', '{t.from && <FromGroups', '{false && <FromGroups', 'an answer says which group it is from', 'world'],
  ['nobody can tell that they are in', 'src/screens/first/first.tsx', '{onlyGoogle ? COPY.keys.google.first : v.line}', '{v.line}', 'whoever came in can tell', 'world'],
  ['an answer from Google that nobody here asked for is taken', 'src/google-way.ts', "one('state') !== asked.state", 'false', 'an answer nobody asked for', 'world'],
  ['the folder is not given, and nobody says so', 'src/google-way.ts', "if (!one('scope').split(' ').includes(LEAVE))", 'if (false)', 'a box that is not ticked', 'world'],
  ['a lost device keeps the key that opens everything', '../../packages/engine/src/keys.ts', 'await account.remove([s.id, ...old]);', 'await account.remove([s.id]);', 'a device that is shut out: Google once', 'world'],
  ['the key at Google does not open what is sealed', 'src/google-key.ts', "sealed: await of('sealed')", 'sealed: crypto.getRandomValues(new Uint8Array(32))', 'what is sealed opens with it too', 'world'],
  ['the line about records on their way stays when they are here', 'src/screens/keys/asked.tsx', "if (comes.value && status.value?.sync === 'synced')", 'if (false)', 'whose records come a moment later', 'world'],
  ['a day from before the records came is shown once more', 'src/engine.ts', 'whole = true; last.clear();', 'whole = true;', 'whose records come a moment later', 'world'],
  ['a link opens nothing for somebody who is in already', 'src/invited.ts', 'if (onlyGoogle && !away) {', 'if (false) {', 'for somebody who is signed in already', 'world'],
  ['the word of a link is lost on the way in with Google', 'src/google-flow.ts', 'await hold(k); /* a code', 'await hold(k); here.done(); /* a code', 'keeps its word for whoever comes in', 'world'],
  ['a button that can only fail stands there for the rest of the day', 'src/google-way.ts', 'return left > 0 && left <= DAY;', 'return false;', 'enough devices came in for one day', 'world'],
  ['the button comes back for a moment after a sign-in that worked', 'src/app.tsx', 'if (onlyGoogle && (cameBack.value ?', 'if (onlyGoogle && !status.value && (cameBack.value ?', 'on a slow phone nothing after Google', 'world'],
  ['another account gets a key for records that Google opens', 'src/google-flow.ts', 'if (now!.google) return', 'if (false) return', 'no other folder gets a key for them', 'world'],
  ['a second key goes into a folder that opens other records', 'src/google-flow.ts', "return d.ok ? { ok: false, line: G.others, other: true } : said(d);", 'break;', 'gets no second key beside them', 'world'],
  ['whoever has a vault is asked about an invite', 'src/screens/first/invite.tsx', 'if (has) void use();', '', 'an invite is used by the yes on its page', 'world'],
  ['the browser is never asked to keep the records', 'src/engine.ts', 'void (ASKS_ALOUD ?', 'void (true ?', 'asked to keep the records', 'world'],
  ['what came of locking is gone before it is read', 'src/screens/keys/devices.tsx', 'if (done.value) return', 'if (done.value && when) return', 'two browsers, one life', 'world'],
  ['the no of the lock lies under its yes, out of sight', 'src/look/parts.css', '  .pair.beside { grid-template-columns: repeat(2, minmax(0, 1fr)); }', '', 'seen together at 360', 'world'],
  ['the invite stays in the address', 'src/arrival.ts', "  history.replaceState(null, '',", "  void (null, '',", 'shown once, a wrong one', 'world'],
  ['the button always says fingerprint', 'src/own.ts', 'own(line, OWN)', 'own(line)', 'has the word for the device it is on'],
  ['whoever comes back has to look for the way in', 'src/look/first.css', '.first.ruled-day .back-again { margin: 6px 0 0; justify-self: start; }', '.first.ruled-day .back-again { display: none; }', 'finds the way in on the first page'],
  ['somebody with a used invite is shown everything at once', 'src/screens/keys/link.tsx', 'const all = !usedUp.value', 'const all = true', 'tapped again', 'world'],
  ['whoever has only a key on paper is asked for another lock first', 'src/screens/keys/gate.tsx', "status.value?.lock === 'paper'", 'false', 'the lock is asked for before the passkey is made', 'world'],
  ['the lock is asked for twice in a row', 'src/screens/keys/devices.tsx', 'makePasskey(undefined, first)', 'makePasskey()', 'let in with one touch', 'world'],
  ['a browser without passkeys is offered one', 'src/can-prf.ts', 'if (!P) return false;', 'if (!P) return true;', 'without passkeys says so', 'world'],
  ['the page shows what was true of the copy when it was last open', 'src/screens/keys/devices.tsx', 's?.copy ?? v.copy', 'v.copy', 'said to be waiting at once', 'world'],
  ['the page of sealed facts asks nobody', 'src/screens/keys/sealed.tsx', 'if (vault) void step(', 'if (vault && !vault) void step(', 'comes late shows itself', 'world'],
  ['a sealed row looks ready while the lock is at work', 'src/screens/keys/sealed.tsx', 'aria-disabled={seen === undefined && lock.busy}', 'aria-disabled={seen === undefined && !lock}', 'while the lock is at work', 'world'],
  ['nobody can ask to try again', 'src/screens/keys/devices.tsx', "{(s?.stopped === 'fault' || asking.value) && <div", '{false && <div', 'put back to an earlier day', 'world'],
  ['nobody can go on without the piece that does not open', 'src/screens/keys/devices.tsx', '{s?.goOn && <div', '{false && <div', 'a piece of the copy that does not open', 'world'],
  ['the paper key that was written down never counts', 'src/screens/keys/recovery.tsx', "const d = await step({ step: 'wrote' }); if (!d.ok)", "const d = { ok: true, line: '' }; if (!d.ok)", 'shown once, a wrong one', 'world'],
  ['the page never says that a key was asked for', 'src/screens/keys/asked.tsx', 'if ((!line && !said.value) || seen.value', 'if ((line && !said.value) || seen.value', 'somebody at an open browser', 'world'],
  ['a passkey is made before the lock is open', 'src/lock.ts', 'if (ask.first && !opened) return', 'if (ask.first && opened) return', 'a passkey beside a key on paper', 'world'],
  ['the bell shows nobody who came', 'src/screens/bell/bell.tsx', '{v?.told && <section', '{v?.told && !v && <section', 'before anybody confirms it', 'world'],
  ['two that were sealed apart look like one', 'src/screens/keys/sealed.tsx', 'if (r.apart) return (', 'if (r.apart && !v) return (', 'of the same kind while apart', 'world'],
  ['a first request that was ended is not sent again', '../../packages/sync/src/http.ts', 'if (r.status < 500 ||', 'if (r.status > 0 ||', 'sends them again without a word', 'world'],
  ['a newer page is told that it is too old', '../../packages/engine/src/relay.ts', "early: 'resting'", "early: 'old'", 'for the minutes in which', 'world'],
  ['words that came before there was a key for the model are put away', '../../packages/engine/src/turns.ts', "why === 'no' || why === 'alone' ? 'held'", "why === 'no' || why === 'alone' || why === 'resting' ? 'held'", 'before there is a key for the model', 'world'],
  ['a key is confirmed although somebody came in with it', 'src/screens/keys/recovery.tsx', '{v?.came ? <Mine', '{v?.came && !v ? <Mine', 'the page asks that first', 'world'],
  ['nobody can say that a device is theirs', 'src/screens/keys/devices.tsx', '{v?.guest && !line.value && <Card>', '{v?.guest && !v && <Card>', 'its number there is enough', 'world'],
  ['a stopped copy is not said in the bell', 'src/screens/bell/bell.tsx', '{v?.notice && <Told', '{v?.notice && !v.notice && <Told', 'put back to an earlier day', 'world'],
  // ---- Promises that no test held (proposal 024)
  ["a yes and a no to ringing say each other's line", "src/parts/offer.tsx", "end(got === 'yes' ? shell ? COPY.willRing : COPY.rings.sent : COPY.noRing", "end(got !== 'yes' ? shell ? COPY.willRing : COPY.rings.sent : COPY.noRing", "leave to ring is asked"],
  ["nothing says that it is being read", "src/screens/say/turn.tsx", "slow.value = true; }, 1000)", "slow.value = true; }, 100000)", "in the first second"],
  ["\"Reading that.\" flashes up at every sentence", "src/screens/say/turn.tsx", "slow.value = true; }, 1000)", "slow.value = true; }, 10)", "in the first second"],
  // ---- Which tablet, and at 7 to 1 (#77)
  ["two buttons that both say only \"Taken\"", "src/parts/rows.tsx", "{markOf(row)}</Button>", "{row.mark}</Button>", "two tablets that wait"],
  ["the button does not say its hour", "src/parts/rows.tsx", "[row.note, row.time?.from].filter(Boolean).join(' ')", "row.note", "two tablets that wait"],
  ["\"not marked\" is as pale as before", "src/look/parts.css", "--attention: var(--attention-firm); ", "", "two tablets that wait"],
  ["the hour of a tablet is as pale as before", "src/look/parts.css", "{ --ink-2: var(--ink-firm); ", "{ ", "two tablets that wait"],
  ["every row is drawn like a medicine", "src/parts/rows.tsx", "(x?.dose ? ' about-dose' : '')", "' about-dose'", "two tablets that wait"],
  ["the page slides away under the finger", "src/parts/rows.tsx", "{ minHeight: `${own.tall}px` }", "undefined", "two tablets that wait", "chromium-large"],
  // ---- Choosing a day in the week (#80)
  ["the week is another page for every day", "src/app.tsx", "wide.value && (at.to === 'today' || at.to === 'day') ? 'beside the week' : ", "", "at no moment is the week missing", "chromium-laptop"],
  ["the day at the left is empty until the new one is there", "src/engine.ts", ": was.current && late !== key ? { ...was.current, old: true } : undefined;", ": undefined;", "at no moment is the week missing", "chromium-laptop"],
  ["nothing in the week shows which day was chosen", "src/look/screens.css", ".chosen ul { outline: 2px solid var(--action); outline-offset: 1px; }", "", "the chosen day is marked in the week", "chromium-laptop"],
  ["today loses its mark", "src/look/screens.css", ".is-today .letters { text-decoration: underline;", ".is-today .letters {", "the chosen day is marked in the week", "chromium-laptop"],
  ["a screen reader is not told which day is chosen", "src/parts/timetable.tsx", "...(day === chosen ? { 'aria-current': 'page' as const } : {})", "", "the chosen day is marked in the week", "chromium-laptop"],
  ["the back button goes through every day that was chosen", "src/screens/week/choose.ts", "replace: wide.value && place.value.to === 'day'", "replace: false", "from two days that were chosen", "chromium-laptop"],
  ["Escape does not lead to today", "src/keys.ts", "      else if (place.value.to === 'day') toToday();\n", "", "from two days that were chosen", "chromium-laptop"],
  ["pressed twice, \"Back to today\" goes past today", "src/screens/week/choose.ts", "if (left === place.value) return;", "", "twice in a row is once", "chromium-laptop"],
  ["the focus is lost with \"Back to today\"", "src/screens/week/choose.ts", "  if (how.focus && wide.value) reach.value = status.value?.dayAt;\n", "", "from two days that were chosen", "chromium-laptop"],
  ["only the letters of a day can be pressed", "src/look/screens.css", ".day-column h2 a::after { content: ''; position: absolute; inset: 0; z-index: 1; }", "", "all of a column can be pressed", "chromium-laptop"],
  ["the letters of a day are too low for a finger", "src/look/screens.css", "color: var(--ink-2); height: 44px;", "color: var(--ink-2); height: 22px;", "all of a column can be pressed", "chromium-laptop"],
  ["the focus does not go with the arrow keys", "src/screens/week/choose.ts", "  if (how.focus) reach.value = day;\n", "", "the arrow keys go from day to day", "chromium-laptop"],
  ["nobody who listens hears which day it is", "src/screens/day/day.tsx", "announce([`${v.title}, ${v.away ?? COPY.today}.`", "void ([`${v.title}, ${v.away ?? COPY.today}.`", "the arrow keys go from day to day", "chromium-laptop"],
  ["the day moves also for whoever asked for less", "src/look/wide.css", "@media (prefers-reduced-motion: no-preference) {\n  .one-day", "@media all {\n  .one-day", "one short movement", "chromium-laptop"],
  ['Escape goes to today although the bar is open', 'src/keys.ts', 'if (over.value) uncover();\n      else if (place.value.to', 'if (over.value) uncover();\n      if (place.value.to', 'Escape first closes', 'chromium-laptop'],
  ['the browser drags the link of the day and not the block', 'src/parts/timetable.tsx', ' draggable={false}>', '>', 'pulled quickly comes along', 'chromium-laptop'],
];

// --lines: only whether each line to break is still there, and the test that must notice it. Some seconds, and no browser. Run it whenever you move a line or call a test something else, and after each merge.
if (process.argv[2] === '--lines') {
  /** What Playwright's -g looks at: the project, the file and the test's name, in one line. */
  const names = (config) => execFileSync('npx', ['playwright', 'test', '-c', config, '--list'], { cwd: path.join(root, 'apps/web'), encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').map((l) => /^\s+\[(.+?)\] › (.+?):\d+:\d+ › (.*)$/.exec(l)).filter(Boolean).map((m) => ({ project: m[1], all: `${m[1]} ${m[2]} ${m.slice(3).join(' ').replaceAll(' › ', ' ')}` }));
  const tests = { usual: names('e2e/playwright.config.ts'), world: names('e2e/world/world.config.ts') }; if (!tests.usual.length || !tests.world.length) { console.log('Playwright lists no tests, so nothing is known'); process.exit(1); }
  const gone = BREAKS.filter(([, file, from]) => { const at = path.join(root, 'apps/web', file); return !existsSync(at) || !readFileSync(at, 'utf8').includes(from); }); for (const [what, file] of gone) console.log(`STALE   ${what}: the line to break is not there any more, in ${file}`);
  const alone = BREAKS.filter(([, , , , guard, project = 'chromium-light']) => { const r = new RegExp(guard, 'i'); return !(project === 'world' ? tests.world : tests.usual.filter((t) => t.project === project)).some((t) => r.test(t.all)); }); for (const [what, , , , guard] of alone) console.log(`ALONE   ${what}: no test is called "${guard}"`);
  const bad = new Set([...gone, ...alone]).size; console.log(bad ? `${bad} of ${BREAKS.length} prove nothing` : `All ${BREAKS.length} lines are there, and the tests that must notice them`); process.exit(bad ? 1 : 0);
}
// --since origin/main, or world --since origin/main: only those near what has changed. A test is found by its name in the files.
const specs = globSync('apps/web/e2e/**/*.spec.ts', { cwd: root }).map((f) => [f, readFileSync(path.join(root, f), 'utf8')]);
const [share0, of] = (process.env.SHARE ?? '0/1').split('/').map(Number), place = process.argv[2] === 'world' ? 'world' : 'usual', rest = process.argv.slice(['world', 'usual'].includes(process.argv[2]) ? 3 : 2), here = BREAKS.filter((b) => (b[5] === 'world') === (place === 'world')), close = pick(root, here, (b) => [path.posix.join('apps/web', b[1]), ...specs.filter(([, s]) => new RegExp(b[4], 'i').test(s)).map(([f]) => f)], (b) => b[2], rest), words = close ? '' : rest[0] ?? '', mine = (close ?? here.filter((b) => b[0].includes(words))).filter((_, i) => i % of === share0);
if (words && !mine.length) { console.log(`No fault here has "${words}" in its name${place === 'world' ? '' : '. Those that need the server: world, and then the words'}`); process.exit(1); }
if (!mine.length) { console.log('No break is in this share, so nothing is proven'); process.exit(1); }
// One processor stays free: a test that fails for want of time would seem to notice. Each lane of the world has ports of its own, and three at the most, because each has a server and two or three windows.
const lanes = Math.min(place === 'world' ? 3 : 6, mine.length, Math.max(1, availableParallelism() - 1)), home = mkdtempSync(path.join(tmpdir(), 'breaks-'));
process.on('exit', () => rmSync(home, { recursive: true, force: true }));
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
/** Each lane breaks a copy of its own, as the files stand now, so nothing here is changed. */
function copy(i) {
  const at = path.join(home, `${i}`), files = execFileSync('git', ['ls-files', '-coz', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter((f) => f && existsSync(path.join(root, f)));
  for (const f of files) cpSync(path.join(root, f), path.join(at, f), { verbatimSymlinks: true });
  // Links and not copies where the disk allows it: nothing here writes into a package that is there.
  try { execFileSync('cp', ['-al', path.join(root, 'node_modules'), at], { stdio: 'pipe' }); } catch { rmSync(path.join(at, 'node_modules'), { recursive: true, force: true }); execFileSync('cp', ['-a', path.join(root, 'node_modules'), at]); }
  return { here: path.join(at, 'apps/web'), env: { ...process.env, PORT: `${4173 + i}`, ...(place === 'world' ? { WORLD: `${4170 + 20 * i}` } : {}) } };
}
const run = (lane, ...a) => new Promise((done) => execFile('npx', a, { cwd: lane.here, env: lane.env, encoding: 'utf8', maxBuffer: 1 << 28 }, (e, out, err) => done({ ok: !e, out: `${out}${err}` })));
const config = (project) => (project === 'world' ? ['-c', 'e2e/world/world.config.ts', '--project', 'chromium'] : ['-c', 'e2e/playwright.config.ts', '--project', project, '--workers', '1']);
const build = (lane) => run(lane, 'vite', 'build', '--mode', 'pictures'), test = (lane, project, guard) => run(lane, 'playwright', 'test', ...config(project), '-g', guard);
const all = Array.from({ length: lanes }, (_, i) => copy(i));
/** Every lane takes the next one as soon as it is free. */
const share = (list, one) => { let next = 0; return Promise.all(all.map(async (lane) => { while (next < list.length) await one(lane, list[next++]); })); };
const stop = (why) => { console.log(why); process.exit(1); };

// A test that fails by itself would seem to notice everything, so first every one of them must pass with nothing broken, and with as much going on beside it as later. What a test guards that fails by itself is not proved; the rest still is.
await Promise.all(all.map(async (lane) => { if (!(await build(lane)).ok) stop('It does not build, so no break proves anything'); }));
const healthy = [], red = new Map();
for (const project of new Set(mine.map((b) => b[5] ?? 'chromium-light'))) {
  const guards = [...new Set(mine.filter((b) => (b[5] ?? 'chromium-light') === project).map((b) => b[4]))];
  for (let i = 0; i < guards.length; i += place === 'world' ? guards.length : 5) healthy.push([project, guards.slice(i, place === 'world' ? undefined : i + 5).join('|')]);
}
await share(healthy, async (lane, [project, guards]) => { const { ok, out } = await test(lane, project, guards); if (ok) return;
  const names = [...new Set([...out.matchAll(/^\s+\d+\) (\[.*?)[ ─]*$/gm)].map((m) => m[1]))]; red.set(project, [...(red.get(project) ?? []), ...names]);
  console.log(`Tests fail with nothing broken (${project})\n${names.join('\n')}\n${out.slice(-9000)}`); if (!names.length) stop('No test says its name, so no break proves anything');
});

let missed = 0;
await share(mine, async (lane, [what, name, from, to, guard, project = 'chromium-light']) => {
  if (red.get(project)?.some((t) => new RegExp(guard).test(t))) { console.log(`UNKNOWN ${what}: its test fails by itself`); missed++; return; }
  const file = path.join(lane.here, name), was = readFileSync(file, 'utf8');
  if (!was.includes(from)) { console.log(`STALE   ${what}: the line to break is not there any more`); missed++; return; }
  writeFileSync(file, was.replace(from, () => to));
  try {
    if (!(await build(lane)).ok) { console.log(`STALE   ${what}: it does not build`); missed++; return; }
    const { ok, out } = await test(lane, project, guard);
    // Failing for want of a test is not noticing.
    const noticed = !ok && /\d+ failed/.test(out);
    console.log(`${noticed ? 'caught ' : 'MISSED '} ${what}`);
    if (!noticed) { missed++; console.log(out.slice(-600)); }
  } finally { writeFileSync(file, was); }
});
console.log(missed ? `${missed} of ${mine.length} went unnoticed` : `All ${mine.length} were noticed`);
process.exit(missed ? 1 : 0);
