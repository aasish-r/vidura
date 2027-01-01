// The screens of Notes and You, for the list in screens.ts.
import { expect } from '@playwright/test';
import { say, type Shot } from './screens.ts';

const FILM = 'Asha wants to see a film tonight. Should I say yes?';
const FRIDAY = '2026-12-18T07:10';
const used: Shot['act'] = async (p) => { await say(p, FILM); await p.getByRole('button', { name: 'Used 1 thing' }).click(); await p.getByRole('link', { name: 'All that went to the AI' }).click(); await expect(p.getByRole('heading', { name: 'What I used' })).toBeVisible(); };

export const YOU: Shot[] = [
  { name: 'Notes', moment: FRIDAY, at: '#/notes' },
  { name: 'Note', at: '#/note/places' },
  { name: 'NoteTags', at: '#/note/places', act: (p) => p.getByRole('button', { name: 'Add a tag' }).click() },
  { name: 'NoteDeleted', at: '#/note/places', act: (p) => p.getByRole('button', { name: 'Delete', exact: true }).click() },
  { name: 'NoteLinks', at: '#/note/balcony' },
  { name: 'Find', act: (p) => say(p, 'What did I say about the Goa budget?') },
  { name: 'You', at: '#/you' },
  { name: 'Memory', at: '#/notes/tag:memory' },
  { name: 'MemoryFind', at: '#/notes/tag:memory', act: async (p) => { await p.getByRole('searchbox').fill('balcony'); await expect(p.getByRole('link', { name: 'She gardens in pots on her balcony.' })).toBeVisible(); } },
  { name: 'Person', at: '#/person/amma' },
  { name: 'MemoryEnded', at: '#/notes/memory:ended' },
  { name: 'KnownCard', at: '#/card' },
  { name: 'MemoryOne', at: '#/note/garden' },
  { name: 'MemoryTags', at: '#/note/garden', act: (p) => p.getByRole('button', { name: 'Add a tag' }).click() },
  { name: 'Used', act: used },
  { name: 'UsedTap', act: async (p) => { await used!(p); await p.locator('.used-row .row-in').last().click(); } },
  { name: 'Reads', at: '#/reads' },
  { name: 'Leaves', at: '#/leaves' },
  { name: 'MayCount', moment: 'ask' },
  { name: 'WishOffer', moment: 'counted', act: (p) => say(p, 'Share my shopping list with Kiran') },
  { name: 'WishWords', moment: 'counted', act: async (p) => { await say(p, 'Share my shopping list with Kiran'); await p.getByRole('button', { name: 'Show me the words' }).click(); await expect(p.getByRole('button', { name: 'Send it' })).toBeVisible(); } },
  { name: 'LeavesCounted', moment: 'counted', at: '#/leaves', act: (p) => p.getByText('What goes next').scrollIntoViewIfNeeded() },
  { name: 'LeavesQuestions', moment: 'counted', at: '#/leaves', act: async (p) => { await p.getByText('Read the questions').click(); await p.getByRole('heading', { name: 'About your life' }).scrollIntoViewIfNeeded(); } },
  { name: 'WhatWentWrong', at: '#/you', act: async (p) => { await p.getByRole('button', { name: 'Tell us what went wrong' }).click(); await p.getByRole('button', { name: 'A reminder did not come, or came late' }).click(); await p.getByRole('heading', { name: 'Which one?' }).scrollIntoViewIfNeeded(); } },
  { name: 'WentWrong', moment: 'counted', at: '#/you', act: async (p) => { await p.getByRole('button', { name: 'Tell us what went wrong' }).click(); await p.getByRole('button', { name: 'Write to the people who make Vidura' }).click(); await p.locator('textarea[name=words]').fill('It put the bank on Friday, and Kiran said Thursday'); await p.getByRole('button', { name: 'Show me what goes' }).click(); await p.getByRole('button', { name: 'Send it' }).scrollIntoViewIfNeeded(); } },
  { name: 'TellMakers', moment: 'counted', at: '#/leaves', act: async (p) => { await p.getByRole('textbox', { name: /^You see everything before it goes/ }).fill('Kiran and I want one shopping list. Call me on 98450 12345'); await p.getByRole('button', { name: 'Show me what goes' }).click(); await p.getByRole('button', { name: 'Send it' }).scrollIntoViewIfNeeded(); } },
  { name: 'Can', act: (p) => say(p, 'What can you do?') },
  { name: 'Forget', act: (p) => say(p, 'Forget everything') },
  { name: 'NewNotes', own: true, at: '#/notes' },
  { name: 'NewYou', own: true, at: '#/you' },
  { name: 'NewMemory', own: true, at: '#/notes/tag:memory' },
  { name: 'NewCard', own: true, at: '#/card' },
  { name: 'NewReads', own: true, at: '#/reads' },
  { name: 'NewLeaves', own: true, at: '#/leaves' },
];
export const YOU_LAPTOP: Shot[] = [
  { name: 'WebNotes', moment: FRIDAY, at: '#/notes' },
  { name: 'WebYou', at: '#/you' },
  { name: 'WebMemoryOne', at: '#/note/garden' },
  { name: 'WebMemory', at: '#/notes/tag:memory' },
  { name: 'WebPerson', at: '#/person/amma' },
];
