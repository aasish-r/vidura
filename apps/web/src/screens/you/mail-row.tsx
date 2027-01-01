// Bank mail on "What Vidura reads". Fetched where it is offered.
import { COPY } from '../../copy.ts';
import { run } from '../../engine.ts';
import { M } from '../../mail-copy.ts';
import { came } from '../../mail-said.ts';
import { MailAsks, MailMade, MailMissing, type MailNow, MailSaid, useMail } from '../../parts/mail.tsx';
import { To } from '../../parts/link.tsx';
import { Paper } from '../../parts/paper.tsx';
import { TakeOut } from '../../parts/take-out.tsx';
import { Button, Voice } from '../../parts/words.tsx';

/** Mail in a browser: what Google will show is said before Google's page opens, and no is as easy as yes. Then one tap for each reading, and one to stop. */
export function MailRow({ r }: { r: MailNow }) {
  const m = useMail(r, 'reads'), back = async (key: string) => { const d = m.refused.told(await run({ do: 'paper', paper: 'mail', key, option: 'mine' })); if (d.ok) came.value = { line: d.line ?? '', ...(d.change ? { change: d.change } : {}) }; };
  return (
    <li class="row list-row used-row"><div class="row-in">
      <span class="name">{r.name}<span class="note">{m.busy ? m.line : r.note}</span>{m.refused.line}</span>
      {!r.on && !m.asking.value && !m.left.value && <Button small onClick={() => { m.asking.value = true; }}>{COPY.connect}</Button>}
    </div>
    {m.unknown && !m.busy && <div class="mail-said"><Voice>{M.unknown}</Voice></div>}
    {r.offer && !m.busy && !m.unknown && !m.asking.value && !came.value && <div class="mail-said"><Voice>{r.offer}</Voice></div>}
    {!m.busy && !m.unknown && !m.asking.value && <MailSaid />}
    {m.left.value && <Paper title={M.stop} asks={m.left.value} onAnswer={m.settle} />}
    {m.asking.value && (!r.on || m.shut) && <MailAsks yes={() => void m.read()} no={() => { m.asking.value = false; }} />}
    {r.missing && !m.busy && !m.left.value && <MailMissing of={r.missing} />}
    {r.on && !m.busy && !(m.asking.value && m.shut) && <div class="ways"><Button small onClick={() => { if (m.shut) m.asking.value = true; else void m.read(); }}>{m.shut ? COPY.connect : M.again}</Button>{r.older && !m.shut && !m.unknown && <button type="button" class="used" onClick={() => void m.year()}>{M.year}</button>}<button type="button" class="used" onClick={() => void m.stop()}>{M.stop}</button></div>}
    {r.asked && !m.left.value && <div class="mailed-row"><p class="second">{r.asked}</p><To place={{ to: 'bell' }} class="used">{M.money.bell}</To></div>}
    {!m.busy && !m.left.value && <MailMade of={r.made} />}
    {!m.left.value && r.outs?.map((x) => <div key={x.key} class="mailed-row"><p class="second">{x.text}</p><Button small look="text" onClick={() => void back(x.key)}>{x.label}</Button></div>)}
    {!m.left.value && <TakeOut of="mail" onOut={() => { came.value = undefined; }} />}
    </li>
  );
}
