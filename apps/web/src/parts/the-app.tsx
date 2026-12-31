// What is said about the phone app: where it is, what Android will ask, and in the app itself that there is a newer one (docs/decisions/239).
import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { machine } from '../phone-app.ts';
import { shell } from '../can-prf.ts';
import { fresh, FROM, lookForNewer, newer, told } from '../newer-app.ts';
import { place } from '../router.ts';
import type { Which } from './app-line.tsx';
import { Rows } from './rows.tsx';

const W = {
  there: 'There is an app for this phone',
  asks: ['It is for Android 12 and later. It comes from this page and not from the Play Store, so Android asks more than usual:',
    ['Your browser may ask whether to keep the file. Keep it, and open it.', 'Android says that this browser may not install apps. Open the settings it offers, allow it, and go back.', 'Tap “Install”. If Google offers to check the app first, let it.'],
    'Afterwards you can take the leave back from your browser, in the same settings.'] as const,
  get: 'Get the app',
  beside: 'How to get the phone app', open: (host: string) => `Open ${host} on your Android phone. A line there offers the app, on the first page and under your name. For an iPhone there is none.`,
  newer: 'There is a newer version of this app.', keeps: 'It is installed over this one, and your records stay. Android asks you before it installs.', getNewer: 'Get the newer version',
} as const;

const HERE = machine(navigator);
if (shell) void lookForNewer();
const Asks = () => <><p>{W.asks[0]}</p><ol role="list">{W.asks[1].map((x) => <li key={x}>{x}</li>)}</ol><p>{W.asks[2]}</p><a class="button plain small" href="./vidura.apk" download="vidura.apk">{W.get}</a></>;
const Newer = () => <><p>{W.keeps}</p><a class="button plain small" href={FROM} target="_blank" rel="noreferrer">{W.getNewer}</a></>;

const Row = ({ name, children }: { name: string; children: ComponentChildren }) => <section class="gutter group"><Rows><li class="row list-row"><details class="the-app row-in"><summary>{name}</summary>{children}</details></li></Rows></section>;

/** On the first page and under You for whoever holds an Android phone, at a computer in words alone, and in the app itself only when there is a newer one. */
export function TheApp({ on }: { on: Which }) {
  const says = on === 'day' && fresh.value && place.value.to === 'today';
  useEffect(() => { if (says) told(); }, [says]);
  if (shell) {
    if (on === 'day') return says ? <section class="card the-app newer-app" aria-label={W.newer}><p>{W.newer}</p><Newer /></section> : null;
    if (!newer.value) return null;
    if (on === 'old') return <div class="the-app"><Newer /></div>;
    return on === 'you' ? <Row name={W.newer}><Newer /></Row> : null;
  }
  if (on === 'beside') return HERE === 'computer' ? <details class="gutter the-app"><summary>{W.beside}</summary><p>{W.open(location.host)}</p></details> : null;
  if (HERE !== 'phone') return null;
  if (on === 'first') return <details class="the-app"><summary>{W.there}</summary><Asks /></details>;
  return on === 'you' ? <Row name={W.there}><Asks /></Row> : null;
}
