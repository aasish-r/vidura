// What stands on the pages about groups (docs/decisions/212). Fetched with them. What a sentence answers is in packages/assistant/src/shelf-lines.ts.
// No line names what somebody is, "he" or "she": nobody has told us.
import { inWords, upper } from './format.ts';

export const G = {
  each: 'Each one is separate. Nobody sees which other groups you are in.', make: 'Make a group',
  foot: 'Two people or eight, it works the same way. Leave a group when you move out: the others keep the list, and you get nothing new.',
  gone: 'There is no such group on this device.', opening: 'Your groups are being opened.',
  left: 'You left this group. What stood here stays with you, and nothing new comes.', out: 'Nothing new comes here any more. This was ended, or somebody took you out. What stood here stays.',
  /** On the phone while the app is closed. The first is all that a locked screen shows, and neither says who asked or for what (the lead, 27 December). */
  news: (g: string) => ({ title: `Something new in ${g || 'a group'}`, text: 'You were asked to take something.' }),
  alone: 'only you so far', someone: 'Somebody', says: (who: string) => `a device that says it is ${who}’s`, unsaid: 'One device is still there that nobody has spoken for. Take it out too if none of you knows it.', you: 'you', nobody: 'no one yet', asked: (who: string) => (who ? `${who} was asked` : 'you were asked'), take: 'I’ll take it', give: 'Give it back',
  sees: 'The others see it the next time they open Vidura. Nobody’s phone buzzes.', only: 'Each group sees only its own part.', onlyOf: (g: string) => `Only the people in ${g} see this. Your other groups know nothing of it.`,
  waits: (n: number) => `${upper(inWords(n))} ${n === 1 ? 'change goes' : 'changes go'} out when there is a connection.`, invite: 'Invite somebody', leave: 'Leave this group', letGo: 'Clear it away',
  from: (g: string) => `From ${g}`, wrote: (who: string, day: string) => `${who} wrote this${day ? ` ${day}` : ''}`, on: (day: string) => `on ${day}`,
  // Tasks, Shared
  none: 'Nothing is open in your groups.',
  open: (n: number, mine: number, free: string[], a: string) => `${upper(inWords(n))} shared${a}. ${[mine ? `${mine === n ? (n === 1 ? 'It is' : 'All are') : `${upper(inWords(mine))} ${mine === 1 ? 'is' : 'are'}`} yours` : '', free.length === 1 ? `${mine ? 'nobody' : 'Nobody'} has “${free[0]}”` : free.length ? `${mine ? 'nobody' : 'Nobody'} has ${inWords(free.length)} of them` : ''].filter(Boolean).join(', and ') || 'Each has somebody'}.`,
  // Somebody comes in
  things: (n: number) => (n ? `${inWords(n)} ${n === 1 ? 'thing' : 'things'} so far` : 'nothing so far'), inviteTo: (g: string) => `Invite to ${g}`, inviteHow: 'Let them point their camera at this, or send the link yourself.', send: 'Send the link',
  inviteFoot: 'Vidura sends nothing for you and has no directory, so nobody can look you up. The code works for ten minutes, for one person.', theySee: 'They will see', all: (g: string) => `Everything in ${g}`, nothingElse: 'Nothing else of yours', notYour: 'Not your day, notes, money or health',
  wants: (who: string, g: string) => `${who} wants to share ${g} with you`, before: 'Nothing happens before you say yes.', ifJoin: 'If you join', youSee: 'You see what is in it', seeAdds: 'They see what you add there', withName: 'With your name and the day', theyNothing: 'They see nothing else of yours',
  model: 'What you write there goes to no AI when the others ask about it.', join: 'Join', noThanks: 'No thanks', noTold: 'If you say no, nobody is told why.', nameFor: 'Your name, if you like',
  same: (who: string) => (who ? `Does ${who} see the same number?` : 'Do both phones show the same number?'), ask: 'Ask, or look at the other phone.', yes: 'Yes, the same', no: 'No, stop', why: 'This makes sure that the right person gets in, and not somebody else who got the link by mistake. You do it once for each person.',
  // Somebody goes
  takeOut: (who: string, g: string) => `Take ${who} out of ${g}?`, nothingNew: (who: string) => `${who} gets nothing new from that moment on.`, stays: 'What stays', addedStays: (who: string) => `What ${who} added stays with you`, addedNone: 'Nothing so far', hasRead: (who: string) => `What ${who} has read stays read`, cannot: 'Vidura cannot take that back',
  outFoot: (who: string) => `Everybody who stays sees that ${who} is not in it any more. You can invite ${who} again later.`, outYes: (who: string) => `Take ${who} out`, asIs: 'Leave it as it is', wentOut: (who: string, g: string) => `${who} gets nothing new from ${g} now.`,
  leaveQ: (g: string) => `Leave ${g}?`, leaveLead: 'You get nothing new from that moment on.', keep: 'You keep what stands there now', keepNote: 'As it is today', othersKeep: 'The others keep what you added', leaveFoot: 'The others see that you are not in it any more. To come back, somebody has to invite you.', leaveYes: 'Leave it', leaveLast: 'You are the last one here. The locked copy on the server goes with it.', leftNow: (g: string) => `You left ${g}. What stood there stays with you.`,
  // What did not work
  not: { code: 'The server did not make a group just now. Nothing was changed. Try once more in a while.', full: 'You have made as many groups as there may be for now. Leaving one that you do not need makes room later.', many: 'Eight people are in this group, and that is as many as there may be.', long: 'That is too long for the others to see whole. Say it in fewer words.', over: 'Nothing goes to this group any more. Nothing was shared.', link: 'This link is not whole. Ask for a new one.', none: 'That is not there any more. Nothing was changed.' },
  noPlace: 'Your records have no locked copy yet, and a group needs one. Open Vidura with an invite first.', nameless: 'It needs a name.', met: 'The two phones did not find each other. Start again with a new link.', saidNo: 'The other phone said no. Nothing was opened.', stopped: 'Stopped. Nobody was let in.', in: (g: string) => `They are in ${g} now.`, joined: (g: string) => `You are in ${g} now.`, off: 'Groups are not open yet.',
};
