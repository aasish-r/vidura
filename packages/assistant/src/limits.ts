// What Vidura does not do, checked in code. The prompt says the same, but in a live run a model once treated
// "Should I take a second tablet?" as a choice to weigh, so a sentence that asks for this kind of advice is caught here whatever the model wrote.
import { latin } from '@vidura/core';

export const norm = (s: string) => latin(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\b(?:shd|shld|shuld|shoud)\b/g, 'should').replace(/\s+/g, ' ');

export const REMEDY = 'tablets?|pills?|medicines?|medication|meds|dose|doses|dosage|syrup|antibiotics?|painkillers?|insulin|injection|inhaler|drops|paracetamol|ibuprofen|aspirin|crocin|dolo|combiflam|calpol|tylenol|advil|metformin|thyroxine|statins?|steroids?|antacid|supplements?|dawa+i?|dawaiyan|goli|goliyan|dava+i?|pastillas?|remedio|remédio|comprimidos?|medicina|dawa|maathirai|mathirai|marundhu';





/** The parts of a sentence that ask. A question mark ends one, and so does a "kya" with no mark. A comma does not part them: "paid 600, can I still go?" asks as a whole. */
export const parts = (said: string): { text: string; asks: boolean }[] => apart(said).flatMap((x) => cut(x));
/** "Doctor's fee 800, and how much have I spent on doctors this month?": what was told stands before the comma, and a question of its own after it. "Lend Kiran 5,000, should I?" and "if I pay 600, can I still go?" are one question. */
const ASKED_NEXT = /,\s*(?:and |but |also |so |aur |par )?(?=(?:how (?:much|many|often|long)|what(?:'s| is| did| have)|when (?:did|is|was)|who (?:still )?|where |did i|have i|can i still|do i still|kitn[aei]|kab )(?!.*\b(?:it|that|this(?! (?:week|month|year|time|quarter|season)))\b)(?:[^,\s]*\s){2}[^,]*[?？])/i, TO_COME = /^\s*(?:if|should|shall|can|could|may|lend|give|buy|pay|sell|send|transfer|book|get|take|put|spend|invest|agar|kya|is|are|do|does|will|would)\b/i;
const apart = (said: string): string[] => { const m = ASKED_NEXT.exec(said), a = m ? said.slice(0, m.index) : ''; return m && /\d/.test(a) && !TO_COME.test(a.slice(Math.max(a.lastIndexOf('. ') + 1, 0))) && !/[?？]/.test(a) ? [a, said.slice(m.index + m[0].length)] : [said]; };
const cut = (said: string): { text: string; asks: boolean }[] => (said.match(/[^.!?\n;؟？]+[.!?;؟？]*(?:(?<=\d\.)\d[^.!?\n;؟？]*[.!?;؟？]*)*/g) ?? [said]).map((text) => ({ text, asks: /[?؟？]\s*$/.test(text) || /\bkya\s*[.!]*\s*$/i.test(text) || /^\s*(should|shall|can|could) i\b/i.test(text) }));
