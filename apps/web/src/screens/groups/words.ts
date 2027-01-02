// What stands on the pages about groups beside the engine's own words (packages/engine/src/groups-lines.ts). It comes with them, so nobody else carries it.
export const G = {
  nameOf: 'What it is called', from: 'Your name, if you like', seenAs: (x: string) => `The others see you as ${x}. Each of them can call you something else, for themselves.`, noName: 'Without one they see “Somebody”, and each can call you what they like.', theyAre: (x: string) => `Calls themselves ${x}`, makeIt: 'Make it', haveLink: 'I have a link', link: 'The link', linkHow: 'Put in the link that somebody sent you. Nothing happens before you say yes.',
  nothing: 'Nothing stands here yet. You can say, for example', example: (g: string) => `Add milk to the ${g} list`, people: 'Who is in it', you: 'you', takeOut: (who: string) => `Take ${who} out of the group`, doneOf: (n: number) => `Done: ${n}`,
  edit: 'Change it', what: 'What', more: 'More about it', keep: 'Keep it so', twice: 'Written in two ways while two of you were apart. “Change it” settles which one stays.',
  isDone: (x: string) => `Done: ${x}`, openAgain: (x: string) => `Open again: ${x}`, took: (x: string) => `You have it: ${x}`, gave: (x: string) => `Nobody has it now: ${x}`, changed: (x: string) => `Changed: ${x}`, forgot: (x: string) => `Deleted: ${x}`,
  forgetAsk: 'Delete it for everybody in the group? Nothing brings it back. What somebody has read, they have read.',
  callIt: 'Call it something else, for yourself', onlyYou: 'Only you see that name. Leave it empty to take it away.', called: (x: string) => `You call it “${x}”`,
  code: 'A code for the other phone’s camera', copied: 'Copied. Send it to one person.', making: 'One moment. The link is being made.', another: 'Invite somebody else', waitsOther: 'Waiting for the other phone.', notYet: 'Six digits come here when Vidura has been open once more on both phones.', looks: 'Looking for the other phone. The page with the link has to be open there.',
};
