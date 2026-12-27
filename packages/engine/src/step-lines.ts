// What the coach says about a step to try. A file of its own, because the first day needs none of it.
export const S = {
  ask: (name: string, short: string, by: string) => `${name} is ${short} behind for ${by}. One small step may move it. Which would you try?`, askOnly: (name: string, by: string) => `${name} has the least room of what you aim for, by ${by}. One small step may help. Which would you try?`, another: 'Another step, in its place:',
  begin: (name: string, at: string) => `Begin ${name} by ${at}`, beginWhy: (n: number, good: string, other: string) => `On the ${n} days with the most of it you began at about ${good}, on the ${n} with the least at ${other}.`,
  least: (n: string, name: string) => `At least ${n} of ${name}`, leastWhy: (n: string) => `One day in four had ${n} or less.`, without: (what: string, name: string) => `${what} stays closed during ${name}`, withoutWhy: (what: string, n: string) => `${what} broke into it for ${n} in two weeks.`,
  own: 'Or in your own words', ownButton: 'Try this', notNow: 'Not now', take: 'Try it', half: (n: string) => `Make it ${n}`, taken: 'That is the one step in play. I ask in the evening whether it was kept.', rests: 'Then I leave it for four weeks.', length: 'A few words, please: from 3 to 120 signs.', oneOnly: 'One step at a time. There is one in play on another line.',
  medicine: 'A tablet is not a step to try. Say that to Vidura below.', secret: 'There may be a secret in this, so I did not write it down.',
  row: (name: string) => `${name}: one small step`, rowNote: 'Something to try, if you like', abouts: { streaming: 'streaming', music: 'music', news: 'papers and news', apps: 'apps', membership: 'memberships' } as Record<string, string>,
  right: (n: number, of: number, on: string) => `Right ${n} of the last ${of}, on ${on}.`, decidedForYou: 'Decided for you', tookBack: 'You took back what I had decided, so it is yours to choose.', askAgain: 'My guesses were wrong twice, so I ask about these again.', checking: 'I need not ask about these. This is the one in twenty, to check that I still guess right.',
  today: 'Was it kept today?', kept: 'Kept', missed: 'Not today', noted: 'Noted.',
};
