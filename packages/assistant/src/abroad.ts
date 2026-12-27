// The five languages besides English and Hindi in which the help page and the way to it are written. Everything else is said in English (#183, #192).
// NOBODY WHO GREW UP WITH THESE LANGUAGES HAS READ THEM YET.

export const CLAIMED = ['es', 'pt', 'fr', 'de', 'it'] as const;
export type Claimed = (typeof CLAIMED)[number];
export const claimed = (code: string | undefined): code is Claimed => (CLAIMED as readonly string[]).includes(code ?? '');
export type Row = readonly [es: string, pt: string, fr: string, de: string, it: string];
export const ABROAD: Record<string, Row> = {
  care: ['Me alegro de que lo hayas dicho. Soy solo un programa, y esto necesita a una persona.', 'Que bom que você disse isso. Sou só um programa, e isto precisa de uma pessoa.', "Vous avez bien fait de le dire. Je ne suis qu'un programme, et il faut ici une personne.", 'Gut, dass du es gesagt hast. Ich bin nur ein Programm, und das hier braucht einen Menschen.', "Hai fatto bene a dirlo. Sono solo un programma, e per questo ci vuole una persona."],
  careNear: ['Si alguien está en peligro o quieres hablar con una persona: a quién llamar', 'Se alguém está em perigo ou você quer falar com uma pessoa: para quem ligar', "Si quelqu'un est en danger ou si vous voulez parler à une personne : qui appeler", 'Wenn jemand in Gefahr ist oder du mit einem Menschen sprechen willst: wen du anrufen kannst', 'Se qualcuno è in pericolo o vuoi parlare con una persona: chi chiamare'],
  careKept: ['Guardado.', 'Guardado.', "C'est gardé.", 'Aufgehoben.', 'Conservato.'],
  careJoke: ['Está bien.', 'Tudo bem.', "D'accord.", 'In Ordnung.', 'Va bene.'],
  careNobodyTold: ['No se ha avisado a nadie.', 'Ninguém foi avisado.', "Personne n'a été prévenu.", 'Niemand wurde benachrichtigt.', 'Nessuno è stato avvisato.'],
};
/** A sentence of the help page in one of the five. Nothing for every other sentence, and then it is English. */
export const sentence = (key: string, code: string | undefined): string | undefined => (claimed(code) && Object.hasOwn(ABROAD, key) ? ABROAD[key][CLAIMED.indexOf(code)] : undefined);
