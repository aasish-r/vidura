// The screens of the first minute, for the list in screens.ts.
import { expect } from '@playwright/test';
import { say, type Shot } from './screens.ts';

const TABLET = 'I take a blood pressure tablet every morning at eight, and I get migraines.', HARD = 'Someone should ask the landlord about the heating';
/** Hello is answered with a tap. */
const hello: Shot['act'] = async (p) => { await p.getByRole('button', { name: 'Madam' }).click(); await expect(p.getByText('People say things like')).toBeVisible(); };

/** The first page with the line and the story, which is switched off (src/first-page.ts): turned on in this one browser. */
const ruled: Shot['act'] = async (p) => { await p.evaluate(() => { localStorage.setItem('first-page', 'try'); }); await p.reload(); await expect(p.getByText('Vidura counsels.', { exact: false }).first()).toBeVisible(); };

const invite: Shot['act'] = async (p) => { await p.evaluate(() => { localStorage.setItem('first-page', 'try'); }); await p.goto('/i#ABCDEFGHJK'); await expect(p.getByRole('button', { name: 'Not now', exact: true })).toBeVisible(); };

export const FIRST: Shot[] = [
  { name: 'Invite', moment: 'new', act: invite },
  { name: 'RuledDay', moment: 'new', act: ruled },
  { name: 'RuledStory', moment: 'new', act: async (p) => { await ruled!(p); await p.getByText('Why this name?').click(); await expect(p.getByText('In the Mahabharata', { exact: false })).toBeVisible(); } },
  { name: 'Hello', moment: 'new' },
  { name: 'HelloName', moment: 'new', act: (p) => p.getByRole('button', { name: 'By my name' }).click() },
  { name: 'FirstSay', moment: 'new', act: hello },
  { name: 'FirstDone', moment: 'new', act: async (p) => { await hello!(p); await say(p, TABLET); await expect(p.getByText('Now in your Vidura')).toBeVisible(); } },
  { name: 'FirstAsks', moment: 'new', act: async (p) => { await hello!(p); await say(p, HARD); await expect(p.getByRole('button', { name: 'Yes, you may' })).toBeVisible(); } },
  { name: 'FirstYes', moment: 'new', act: async (p) => { await hello!(p); await say(p, HARD); await p.getByRole('button', { name: 'Yes, you may' }).click(); await expect(p.getByText('Now in your Vidura')).toBeVisible(); } },
  { name: 'FirstNo', moment: 'new', act: async (p) => { await hello!(p); await say(p, HARD); await p.getByRole('button', { name: 'No, keep it here' }).click(); await expect(p.getByText('I have done nothing else.', { exact: false })).toBeVisible(); } },
  // Nobody here could read it, and a heavy word stands in it: a second, quiet line under "Kept".
  { name: 'FirstNear', moment: 'new', act: async (p) => { await hello!(p); await say(p, HARD); await p.getByRole('button', { name: 'No, keep it here' }).click(); await say(p, 'since the wedding there is a lot of beating in that house'); await expect(p.getByRole('button', { name: /^If somebody is in danger/ })).toBeVisible(); } },
  { name: 'FirstNow', moment: 'new', act: async (p) => { await hello!(p); await say(p, 'I have chest pain'); await expect(p.locator('a[href="tel:112"]')).toBeVisible(); } },
  { name: 'FirstCareTelugu', moment: 'new', act: async (p) => { await hello!(p); await say(p, 'నాకు బతకాలని లేదు'); await expect(p.locator('a[href="tel:14416"]')).toBeVisible(); } },
  { name: 'FirstStill', moment: 'new', act: async (p) => { await hello!(p); await say(p, 'I had chest pain last week'); await expect(p.getByRole('button', { name: 'Yes, now' })).toBeVisible(); } },
  { name: 'FirstHowMany', moment: 'new', act: async (p) => { await hello!(p); await p.getByRole('textbox', { name: 'Tell Vidura, or ask' }).fill('I have taken all my BP tablets'); await p.keyboard.press('Enter'); await expect(p.getByRole('button', { name: 'More than that' })).toBeVisible(); } },
  { name: 'FirstDay', moment: 'new', act: async (p) => { await hello!(p); await say(p, 'Dentist on Tuesday at four, and call the landlord'); await p.getByRole('button', { name: 'Day' }).click(); await expect(p.locator('.day')).toBeVisible(); } },
];
export const FIRST_LAPTOP: Shot[] = [{ name: 'WebInvite', moment: 'new', act: invite }, { name: 'WebRuledDay', moment: 'new', act: ruled }, { name: 'WebHello', moment: 'new' }, { name: 'WebFirstSay', moment: 'new', act: hello }];
