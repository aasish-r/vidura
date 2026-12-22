// Every part on one page, for whoever builds a screen and for the picture tests. Not in a release.
import 'virtual:tokens.css';
import './look/base.css';
import './look/parts.css';
import './look/screens.css';
import './look/track.css';
import { useSignal } from '@preact/signals';
import type { Drawing } from '@vidura/engine';
import { render } from 'preact';
import { Bars, Chart, Lane, Lanes, LineSpark, ShareBar, Weeks } from './parts/drawing.tsx';
import { Futures } from './parts/futures.tsx';
import { DayRow, Facts, GroupHead, ListRow, NowRow, Rows, SleepBand, StripRow, TaskRow } from './parts/rows.tsx';
import { Button, Card, Field, FootNote, Pair, Said, Segmented, Title, Undo, Voice } from './parts/words.tsx';
import { followTextSize } from './text-size.ts';

const point = (x: number, y: number) => ({ x, y, at: '', value: '' });
const line = (more: Partial<Drawing> = {}): Drawing => ({
  months: [{ x: 0.02, text: 'Oct' }, { x: 0.2, text: 'Nov' }, { x: 0.36, text: 'Dec' }, { x: 0.6, text: 'Jan' }, { x: 0.8, text: 'Feb' }],
  lived: [[point(0, 0.27), point(0.16, 0.35), point(0.24, 0.31), point(0.33, 0.4), point(0.4, 0.57), point(0.44, 0.69)]], now: 0.44,
  path: [{ x: 0.44, y: 0.69 }, { x: 0.71, y: 0.77 }], target: { x: 0.71, y: 0.77, text: '3h a day · 31 Jan' }, marks: [{ x: 0.4, text: '8 December, made smaller: phone in the hall till 11.' }], ...more,
});
const gap = line({ lived: [[point(0, 0.6), point(0.1, 0.5)], [point(0.26, 0.55), point(0.44, 0.48)]], path: undefined, target: undefined, marks: [] });

function Parts() {
  const side = useSignal<'me' | 'both'>('me');
  return (
    <main class="phone">
      <Title note="Each part as the design draws it.">Parts</Title>
      <div class="gutter"><Voice>Six placed, madam. One does not fit.</Voice></div>
      <div class="turn"><Said>Asha wants to see a film tonight. Should I say yes?</Said></div>
      <div class="day">
        <SleepBand parts={['Slept 7h 20m', 'Up 06:30']} /><SleepBand parts={['Last night · not seen']} known={false} />
        <ol role="list" class="rows plain">
          <DayRow row={{ id: '1', name: 'Run', time: { from: '07:00' }, right: '5.2 km', tone: 'done' }} />
          <DayRow row={{ id: '2', name: 'Tablet', time: { from: '08:00' }, right: 'not marked', tone: 'attention' }} />
          <NowRow at="16:40" />
          <DayRow when="today" row={{ id: '3', name: 'Pay the electricity bill', right: 'last day', tone: 'attention' }} />
          <DayRow row={{ id: '4', name: 'Film with Asha', time: { from: '19:30' }, note: 'till 22:20', right: 'new', tone: 'plan', strong: true }} />
          <DayRow row={{ id: '5', name: 'A name long enough that it has to go on over a second line of its own', time: { from: '21:00' }, right: '₹12,34,567' }} />
        </ol>
      </div>
      <div class="gutter"><Rows>
        <StripRow row={{ id: '6', name: 'Fri 18', note: 'Run 07:00 · Guitar 19:00', strip: { spoken: 'Friday: sleep, a run, work, guitar.', parts: [{ kind: 'sleep', share: 405 }, { kind: 'free', share: 15 }, { kind: 'own', share: 45 }, { kind: 'free', share: 105 }, { kind: 'work', share: 480 }, { kind: 'free', share: 345 }, { kind: 'sleep', share: 45 }] } }} />
        <ListRow row={{ id: '7', name: 'Salary account', note: 'on 16 December', right: '₹48,200', go: { to: 'haveOwe' } }} />
      </Rows>
      <GroupHead name="Goa trip" kind="goal" go={{ to: 'goal', id: 'goa' }} />
      <ul role="list" class="rows plain"><TaskRow row={{ id: '8', name: 'Book the flights', right: 'no day', tick: 'open' }} /><TaskRow row={{ id: '9', name: 'Pick the dates with Asha', right: 'done', tick: 'done', tone: 'done' }} /></ul></div>
      <Facts facts={[{ label: 'Amount', value: '₹1,840' }, { label: 'Due', value: 'Today, 17 December' }]} source="Read on this phone." />
      <div class="gutter-card choosing">
        <Futures lead stacked size="large" onChoose={() => {}} futures={[
          { key: 'go', label: 'Go', fits: true, when: 'Tonight', day: [{ id: 'f', name: 'Film with Asha', time: { from: '19:30', to: '22:20' } }], costs: [{ text: '₹600 from the Goa fund', kind: 'money' }], lines: [{ id: 'fund', name: 'Goa fund', before: '₹74,000', after: '₹73,400', drawing: line() }], button: 'Go, and move the review' },
          { key: 'stay', label: 'Stay in', fits: true, when: 'Tonight', day: [{ id: 'r', name: 'Review done by 19:30' }], costs: [{ text: 'The evening with Asha', kind: 'without' }], lines: [], button: 'Stay in' },
        ]} />
      </div>
      <div class="gutter-card"><Pair><Button look="firm">Renew</Button><Button look="firm">Let it lapse</Button></Pair><Undo change="none" /> <Button look="text">Stay here a while</Button></div>
      <div class="gutter"><Segmented name="Who sees it" value={side.value} onPick={(k) => { side.value = k; }} options={[{ key: 'me', label: 'You' }, { key: 'both', label: 'Everyone' }]} /><Field label="Your name" /></div>
      <Lanes of={line()}>
        <Lane name="Deep work" value="2h 50m a day" drawing={line()} go={{ to: 'line', id: 'deep' }} said="2 hours 50 a day now. The path reaches 3 hours on 31 January." /><Lane name="Weight" value="64.1 kg" drawing={gap} said="64.1 kg on Monday. No data from 3 to 20 November." />
      </Lanes>
      <Card label="Bars"><Bars bars={[{ label: 'Food', share: 0.76, text: '₹9,400' }, { label: 'Travel', share: 0, text: '0' }, { label: 'Cash', text: 'not known' }]} /><LineSpark drawing={line()} name="Deep work, rising" /><ShareBar shares={[{ label: 'Sleep', share: 1, text: '51h' }, { label: 'Work', share: 0.8, text: '44h' }, { label: 'People', share: 0.2, text: '9h' }, { label: 'Not seen', share: 0.9, text: '51h', unseen: true }]} /><Weeks months={['October', 'November', 'December']} weeks={['before', 'noted', 'none', 'none', 'noted', 'none', 'noted', 'noted', 'none', 'noted', 'noted', 'noted'].map((is, i) => ({ is: is as 'none', text: `Week ${i + 1}: ${is}` }))} /></Card>
      <Chart drawing={{ ...line(), said: 'Deep work, with a step.', marks: [{ x: 0.2, y: 0.3, text: '17 Nov · No phone before lunch', when: '17 Nov', name: 'No phone before lunch', note: 'Kept on 7 of 20 days' }] }} />
      <FootNote>One note at the foot of a page at most.</FootNote>
    </main>
  );
}
followTextSize();
render(<Parts />, document.getElementById('app')!);
