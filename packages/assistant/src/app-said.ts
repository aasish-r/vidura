// "Instagram is work for me": the word for an app on the phone, read here and nowhere else (#185). Only the whole name of an app that was seen on the phone counts, so no other sentence is taken for one.
import type { AppSaid } from './hands.ts';

export const appLine = (x: { name: string; as: AppSaid['as'] }): string => ({ takes: `Noted. ${x.name} takes your time, on the days before too.`, useful: `Noted. ${x.name} is useful, on the days before too.`, none: `Noted. ${x.name} is not counted, on the days before either.` })[x.as];
