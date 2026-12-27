// The small words around an answer in the five languages: "You said", "something I know", "Searched on this phone". Comes with five.ts, when a sentence is said in one of them (#182).
// NOBODY WHO GREW UP WITH THESE LANGUAGES HAS READ THEM YET, as in abroad.ts.
import type { Row } from './abroad.ts';

/** The small words around an answer, by the English ones that stand there otherwise (`dressed` in abroad.ts). Dates and the names of pages stay as the pages around them have them. */
const SMALL: Record<string, Row> = {
  'You said': ['Dijiste', 'Você disse', 'Vous avez dit', 'Du hast gesagt', 'Hai detto'], 'Shared with you': ['Compartido contigo', 'Compartilhado com você', 'Partagé avec vous', 'Mit dir geteilt', 'Condiviso con te'],
  'A note': ['Una nota', 'Uma nota', 'Une note', 'Eine Notiz', 'Una nota'], 'Notes': ['Notas', 'Notas', 'Notes', 'Notizen', 'Note'], 'What I know': ['Lo que sé', 'O que eu sei', 'Ce que je sais', 'Was ich weiß', 'Quello che so'],
  'In your records': ['En lo que tienes guardado', 'No que você guardou', 'Dans ce que vous avez noté', 'In deinen Einträgen', 'In quello che hai salvato'], 'What I found': ['Lo que encontré', 'O que encontrei', "Ce que j'ai trouvé", 'Was ich gefunden habe', 'Quello che ho trovato'],
  'The figures': ['Las cifras', 'Os números', 'Les chiffres', 'Die Zahlen', 'Le cifre'], 'After the last one like this, you said': ['Después de la última como esta, dijiste', 'Depois da última como esta, você disse', 'Après la dernière fois, vous avez dit', 'Nach dem letzten Mal hast du gesagt', "Dopo l'ultima volta come questa, hai detto"],
  task: ['tarea', 'tarefa', 'tâche', 'Aufgabe', 'attività'], repeats: ['se repite', 'se repete', 'se répète', 'wiederholt sich', 'si ripete'], line: ['línea', 'linha', 'ligne', 'Linie', 'linea'], goal: ['meta', 'meta', 'objectif', 'Ziel', 'obiettivo'], project: ['proyecto', 'projeto', 'projet', 'Projekt', 'progetto'],
  note: ['nota', 'nota', 'note', 'Notiz', 'nota'], 'something I know': ['algo que sé', 'algo que eu sei', 'une chose que je sais', 'etwas, das ich weiß', 'una cosa che so'], question: ['pregunta', 'pergunta', 'question', 'Frage', 'domanda'], card: ['ficha', 'ficha', 'fiche', 'Karte', 'scheda'], file: ['archivo', 'arquivo', 'fichier', 'Datei', 'file'],
  'I will remember': ['Lo recordaré', 'Vou me lembrar', 'Je m’en souviendrai', 'Ich merke es mir', 'Lo ricorderò'], 'Now in your Vidura': ['Ahora en tu Vidura', 'Agora no seu Vidura', 'Maintenant dans votre Vidura', 'Jetzt in deinem Vidura', 'Ora nel tuo Vidura'], 'That is all the setup there is.': ['No hay nada más que preparar.', 'Não há mais nada para configurar.', "Il n'y a rien d'autre à préparer.", 'Mehr ist nicht einzurichten.', 'Non c’è altro da preparare.'],
  'You said so today.': ['Lo dijiste hoy.', 'Você disse isso hoje.', "Vous l'avez dit aujourd'hui.", 'Du hast es heute gesagt.', 'Lo hai detto oggi.'], 'You said so yesterday.': ['Lo dijiste ayer.', 'Você disse isso ontem.', "Vous l'avez dit hier.", 'Du hast es gestern gesagt.', 'Lo hai detto ieri.'],
  today: ['hoy', 'hoje', "aujourd'hui", 'heute', 'oggi'], tonight: ['esta noche', 'hoje à noite', 'ce soir', 'heute Abend', 'stasera'], tomorrow: ['mañana', 'amanhã', 'demain', 'morgen', 'domani'], yesterday: ['ayer', 'ontem', 'hier', 'gestern', 'ieri'],
  'Searched on this phone, by word and by date.': ['Buscado en este teléfono, por palabra y por fecha.', 'Procurado neste telefone, por palavra e por data.', 'Cherché sur ce téléphone, par mot et par date.', 'Auf diesem Telefon gesucht, nach Wort und Datum.', 'Cercato su questo telefono, per parola e per data.'],
  'Searched on this device, by word and by date.': ['Buscado en este dispositivo, por palabra y por fecha.', 'Procurado neste aparelho, por palavra e por data.', 'Cherché sur cet appareil, par mot et par date.', 'Auf diesem Gerät gesucht, nach Wort und Datum.', 'Cercato su questo dispositivo, per parola e per data.'],
  wentToWord: ['Líneas que fueron al modelo para redactar esto: {n}.', 'Linhas que foram ao modelo para escrever isto: {n}.', 'Lignes envoyées au modèle pour rédiger ceci : {n}.', 'Zeilen, die für diesen Text zum Modell gingen: {n}.', 'Righe andate al modello per scrivere questo: {n}.'],
};
interface Around { note?: string; lead?: string; right?: string }
interface Drawn { became?: Around[]; lists?: { title: string; rows: Around[] }[]; quote?: { intro: string }; first?: { title: string; foot: string }; foot?: string }
/** Only whole words that code wrote: titles, notes and days. A row's name is what the person said, and stays. `i`: which of the five. */
export function dress<T>(turn: T, i: number): T {
  const t = turn as Drawn, of = (s: string) => SMALL[s]?.[i] ?? s, row = (r: Around): Around => ({ ...r, ...(r.note && { note: of(r.note) }), ...(r.lead && { lead: of(r.lead) }), ...(r.right && { right: of(r.right) }) });
  // "Searched on this phone, by word and by date. Four lines went to the model to word this."
  const foot = (s: string): string => { const m = /^(Searched .*?date\.)(?: (\S+) lines? went to .*)?$/.exec(s), n = m?.[2] && Math.max(0, COUNTS.indexOf(m[2])); return m ? [of(m[1]), n === undefined ? '' : SMALL.wentToWord[i].replace('{n}', `${n || m[2]}`)].filter(Boolean).join(' ') : of(s); };
  return { ...turn, ...(t.became && { became: t.became.map(row) }), ...(t.lists && { lists: t.lists.map((l) => ({ title: of(l.title), rows: l.rows.map(row) })) }), ...(t.quote && { quote: { ...t.quote, intro: of(t.quote.intro) } }), ...(t.first && { first: { title: of(t.first.title), foot: of(t.first.foot) } }), ...(t.foot && { foot: foot(t.foot) }) };
}
const COUNTS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
