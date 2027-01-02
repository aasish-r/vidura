// What Vidura says about asking somebody in a group from a plan. No "he" or "she": nobody has told us.
const and = (x: string[]): string => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} and ${x.at(-1)}`);
export const A = {
  and, ask: (who: string) => `Ask ${who}`, askLow: (who: string) => `ask ${who}`, askIn: (who: string, g: string) => `Ask ${who} in ${g}`,
  went: (at: string, what: string, g: string) => `${at}. It stands in ${g}, and is yours until somebody takes it. Only “${what}” with its day and hour is there, not why.`,
  goes: (at: string, what: string, g: string | undefined) => `${at}. It goes into ${g ?? 'the group you choose'} when you keep the plan, and stays yours until somebody takes it. Only “${what}” with its day and hour goes there, not why.`,
  somebody: 'Somebody', asked: (who: string) => `${who} is asked`, taken: (who: string) => `${who} has it`, done: () => 'done', yours: () => 'still yours',
  notAsked: (what: string[]) => `Nobody was asked for ${and(what)}: that did not work. It is still yours.`,
  tookIt: (all: { who: string; what: string; group: string }[]) => `${and(all.map((x) => `${x.who} has already taken “${x.what}”`))}, so ${all.length > 1 ? 'these stay' : 'it stays'} in ${and([...new Set(all.map((x) => x.group))])}. Telling ${and([...new Set(all.map((x) => x.who))])} is up to you.`,
};
