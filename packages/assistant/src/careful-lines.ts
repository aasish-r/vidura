// Our first sentence for each kind of careful choice, in all seven languages: English, Hindi, Spanish, Portuguese, French, German, Italian.
// A file of its own, fetched when a choice is a careful one (`words` in careful.ts).
// NOBODY WHO GREW UP WITH THESE LANGUAGES HAS READ THEM YET, but for the English.
export const CAREFUL = {
  askBody: 'Before you decide, a doctor, a nurse or a pharmacist can tell what this means.',
  askLaw: 'Before you sign, answer or hand anything over, a lawyer or the office itself can tell what follows from it.',
  askMoney: 'Before any money goes or you promise any, somebody independent, such as your bank, can tell what you could lose.',
  askChild: 'Hear first what the child wants and what the child is afraid of, and ask somebody who knows them well, such as a teacher or a doctor.',
  askHousehold: 'Before you answer, ask everybody who lives there, and whoever decides about the home.',
  askSomebody: 'A wrong step could cost much here. Ask first somebody who knows such things and gains nothing by it.',
} as const satisfies Record<string, string>;
