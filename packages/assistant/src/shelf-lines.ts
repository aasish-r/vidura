// What Vidura says about things that people share (docs/decisions/212). A part of lines.ts that comes only to somebody who shares something: docs/design/voice.md rules here too, and the same test reads it.
import { spoken, type Voice } from './lines.ts';

export const SHELF_LINES = {
  put: { en: '{things}: with {shelf} now.' },
  told: { en: 'Written down for {shelf}. They see it when they next open Vidura.' },
  yours: { en: 'You have {thing}. {shelf} can see that.' },
  /** It is in the group for all to see, and one of them is meant. When their phone says so nobody here knows, so no hour is promised. */
  asked: { en: '{thing}: in {shelf} now, {who} is asked.' },
  waits: { en: '{who} was asked, and has not answered yet.' },
  free: { en: 'Nobody has {thing} now.' },
  done: { en: '{thing} is done, for {shelf} too.' },
  /** The group first: whoever asks has to see at once where it is from. The words stand below it, with who wrote them (`from` in the turn), and are not kept among one's own. */
  heard: { en: 'This is from {shelf}.' },
  copied: { en: 'A copy of {things} is with {shelf} now. The other one stays where it is.' },
  called: { en: 'I know {shelf} as “{name}” too. Only you do.' },
  yoursToo: { en: 'Yours alone: {things}' },
  someone: { en: 'Somebody' },
  you: { en: 'You' },
  has: { en: '{who} has it.' },
  nobody: { en: 'Nobody has it yet.' },
  open: { en: 'Still open with {shelf}: {things}.' },
  empty: { en: 'Nothing is open with {shelf}.' },
  which: { en: 'For which group{, address}? Nothing is shared until you choose.' },
  /** Something they pointed at and did not say again: it stands there before anybody else reads it. */
  whichFor: { en: '“{things}”: for which group{, address}? Nothing is shared until you choose.' },
  byItself: { en: 'Nothing went to a group. Say that part by itself, and it does.' },
  /** A name that nobody there has. What they answer is kept for them alone, so it is asked once. */
  who: { en: 'Nobody in {shelf} is called “{name}”{, address}. Who is it? {thing} is with nobody until you choose.' },
  whoNow: { en: 'I know {who} as “{name}” now. Only you do.' },
  /** Somebody is asked to do something, and nobody knows yet who that is. Nothing is done before the answer, and then all of it is. */
  whoIs: { en: 'Who is {who}{, address}? “{thing}” waits for your answer.' },
  nobodyHere: { en: 'Nobody here' },
  notInAny: { en: '{they} is not in a group yet' },
  notInThat: { en: '{they} is not in {shelf} yet' },
  /** In no group at all. Said once in a while, and not beside each request. */
  couldGroup: { en: 'If you had a group together, {who} could see it there.' },
  onlyYou: { en: 'Nobody but you is in {shelf} yet, so {who} cannot be asked. {thing} stays there.' },
  /** The thing is there, which is certain, and the one it is for is not. `who`: "your sister", "Neha". `they`: the same once more, as the sentence has it: "She", and never more than they said themselves. */
  putFor: { en: '{things}: with {shelf} now, for {who}. {they} is not in {shelf} yet.' },
  notIn: { en: '{they} is not in {shelf} yet.' },
  notInIt: { en: '{they} is not in it yet' },
  invite: { en: 'Invite {whom}' },
  putWho: { en: '{things}: with {shelf} now. Nobody there is called “{name}”{, address}. Who is it?' },
  noSuchGroup: { en: 'You have no group called “{name}”{, address}. For which one is it? Nothing is shared until you choose.' },
  noGroup: { en: 'You are in no group called “{name}” yet.' },
  make: { en: 'Make a group' },
  onlyMine: { en: 'Only mine' },
  wentAway: { en: 'That group is not open any more. Nothing was shared.' },
  whichThing: { en: 'Which one: {names}? Say it once more by its name.' },
  notThere: { en: 'Health, money and secret numbers do not go to others from here. It is not shared.' },
  notFound: { en: 'I have nothing by that name to share.' },
} as const satisfies Record<string, { en: string }>;
export const sayShelf = (key: keyof typeof SHELF_LINES, slots: Record<string, string>, v: Voice): string => spoken(SHELF_LINES[key].en, slots, v);
