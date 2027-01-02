// What is said where a name is asked about (name-asks.ts).
const some = (n: number): string => `${n} ${n === 1 ? 'payment' : 'payments'}`, them = (n: number): string => (n === 1 ? 'it' : 'them'), came = (n: number): string => (n ? ` ${n === 1 ? 'One sum' : `${n} sums`} came back from there.` : '');

export const M = {
  what: (name: string) => `What is ${name}?`, whatFor: (name: string) => `What did you pay ${name} for?`,
  paid: (n: number, sum: string, day: string, back: number) => `${n === 1 ? `One payment of ${sum}${/^(?:today|yesterday)$/.test(day) ? `, ${day}` : ` on ${day}`}.` : `${some(n)}, ${sum} together. The last one was ${/^(?:today|yesterday)$/.test(day) ? '' : 'on '}${day}.`}${came(back)}`,
  others: (n: number) => `Show ${n === 1 ? 'the other one' : `the ${n} others`}`,
  which: (name: string, at: string) => `You pay more than one ${name}. This is the one at ${at}.`,
  holds: 'Your answer holds for all payments to this name, the earlier ones and the ones to come. You can change it later.', holdsAgain: 'Your new answer moves all payments to this name. What you sorted one by one stays where it is.',
  lent: (who: string) => `Lent to ${who}`, back: (who: string) => `Paid back to ${who}`, skip: 'Skip', ifSkipped: 'Skip, and I do not ask about this name again for three months.',
  sorted: (n: number, name: string, sum: string, to: string, back: number) => `${some(n)} to ${name}, ${sum}, ${n === 1 ? 'is' : 'are'} now under “${to}”.${came(back)} Later ones go there too.`,
  onlyThis: (sum: string) => `Only this payment of ${sum}`, othersStay: 'Your other payments to this name stay as they are. This one stays where you put it, also when you sort the others later.', sortedOne: (name: string, sum: string, to: string) => `This payment to ${name}, ${sum}, is now under “${to}”. The others stay as they are.`,
  isLent: (n: number, sum: string, who: string) => `${some(n)}, ${sum}: ${who} owes you that now, and I do not count ${them(n)} as spending. Later payments I ask about again.`,
  isBack: (n: number, sum: string, who: string) => `${some(n)}, ${sum}, paid back to ${who}. I do not count ${them(n)} as spending. Later payments I ask about again.`,
  skipped: (name: string) => `Skipped. ${name} stays under “Not sorted yet”. To sort it later, tap one of its payments.`,
  stands: (name: string, to: string) => `You sorted all payments to ${name} under “${to}”.`, again: 'Change that', gone: 'These payments have changed meanwhile. Nothing was sorted.',
};
