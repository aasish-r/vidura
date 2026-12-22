// A page that a mistake of ours keeps from being drawn says so, and offers the way to the mended version. The rest of Vidura goes on working.
import { useSignal } from '@preact/signals';
import { Component, type ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { COPY } from '../copy.ts';
import { status } from '../engine.ts';
import { breaks, broken, caught, heals } from '../mistakes.ts';
import { loadAnew } from '../offline.ts';
import { announce } from './announce.tsx';
import { Button } from './words.tsx';

let count = 0;
/** What is in it is drawn, or `instead` if that fails. It never takes the rest of the page with it. `of`: what it shows. After a failure something else is tried afresh. */
export class Safe extends Component<{ children: ComponentChildren; of?: unknown; instead?: () => ComponentChildren }, { failed: boolean }> {
  part = `drawn ${++count}`;
  override state = { failed: false };
  override componentDidCatch(e: unknown) { caught(e); breaks(this.part); this.setState({ failed: true }); }
  override componentDidUpdate(was: { of?: unknown }) { if (this.state.failed && was.of !== this.props.of) { heals(this.part); this.setState({ failed: false }); } }
  override componentWillUnmount() { heals(this.part); }
  render() { return this.state.failed ? this.props.instead?.() ?? null : this.props.children; }
}

/** A reload alone brings the same version again, so this asks for a newer one first. */
export function TryAgain() {
  const busy = useSignal(false);
  return <Button disabled={busy.value} onClick={() => { busy.value = true; void loadAnew(); }}>{COPY.again}</Button>;
}

function Card() {
  // That the records are safe is said where it is known: they are open.
  const line = status.value?.ready && !status.value.trouble ? COPY.cannotShow.safe : COPY.cannotShow.ours;
  useEffect(() => { announce(line); }, [line]);
  return <div class="card cannot-show"><p>{line}</p><TryAgain /></div>;
}
export const CannotShow = () => (broken.value.size ? <Card /> : null);
