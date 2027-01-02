// What the phone says by itself about a choice, and one line for each kind of cost. No other answer needs them, so no opening pays for them: they come with what weighs a choice (`speak` in shared.ts).
// NOBODY WHO GREW UP WITH THE OTHER SIX LANGUAGES HAS READ THEM YET.
import type { Entry } from './lines.ts';

export const CHOICE = {
  fitsFree: { en: 'There is time for it{, address}.' },
  nothingBetween: { en: 'Either is easy enough. Nothing hangs on it.' },
  ownRule: { en: 'One of your rules: “{rule}”.' },
  yours: { en: 'This one is yours to decide.' },
  notKnown: { en: 'Nothing you have told me says which one is right. {who} can tell.' },
  whoPapers: { en: 'The office that takes the papers' },
  whoLaw: { en: 'A lawyer or an accountant' },
  whoMoney: { en: 'The bank or an accountant' },
  restNotKnown: { en: 'What else would follow is not known here. {who} can tell.' },
  noteBoth: { en: 'I can keep what speaks for each until you have slept on it.' },
  beforeSign: { en: 'Before you sign or pay, a lawyer or somebody independent can tell what it binds you to.' },
  beforeGo: { en: 'Whether your body is ready for it, a doctor or a nurse can tell before you go.' },
  cannotWeighFor: { en: 'I cannot weigh this one for you. What would help {name} most right now?' },
  cannotWeigh: { en: 'I cannot weigh this one for you. Who is touched by it most, and what would help them right now?' },
  tooGood: { en: 'A promise to double money is itself the warning. Nothing is lost by paying nothing until somebody independent has looked.' },
  tellNobody: { en: 'That alone is reason enough to ask first what the money is for, and when it comes back.' },
  tooTired: { en: 'After so long awake, a wheel or a machine is a danger to you and to others.' },
  nothingNow: { en: 'That can wait. Nothing needs deciding now.' },
  someoneElse: { en: 'Could someone else take one of the two, or could one be earlier?' },
  ifYes: { en: 'If you do, {costs}.' },
  ifThis: { en: 'If it is {thing}, {costs}.' },
  oneToAnother: { en: 'Could somebody else take {b}, so that there is time for {a}?' },
  oneMoves: { en: 'Can the day of {b} still change? Then there is time for {a}.' },
  ifNo: { en: 'If not, {costs}.' },
  restBelow: { en: 'The rest is below.' },
  noPlaceFound: { en: 'I did not find a place for it. Another day may have one.' },
  notWeighedBut: { en: 'I do not help with choices yet. What you have told me that touches it: {things}.' },
} as const satisfies Record<string, Entry>;

/** One cost each, for the line that the phone writes by itself: "If you do, the morning run is left out this time and ₹700 comes out of the Goa fund." */
export const COSTS = {
  below: { en: 'the account runs {value} short before the next money comes in' },
  sleep: { en: 'you lose {value} of sleep' },
  clash: { en: 'it clashes with {thing}, at the same hour' },
  late: { en: '{thing} will be late' },
  fund: { en: '{value} comes out of {thing}' },
  less: { en: 'there is {value} less for {thing}' },
  brings: { en: '{value} would go to {thing}' },
  owed: { en: 'there is {value} less to pay {thing} with' },
  unplaced: { en: '{thing} is left without a day' },
  moved: { en: '{thing} moves to {value}' },
  canMove: { en: '{thing} can move to {value}' },
  skipped: { en: '{thing} is left out this time' },
  shorter: { en: 'there is {value} less for {thing}' },
  shorterBare: { en: 'there is less time for {thing}' },
  without: { en: 'you miss {thing}' },
  /** What is sold later still brings its money. */
  later: { en: '{value} for {thing} comes later' },
  ends: { en: '{thing} is left out' },
} as const;
