/** The rules for reading a sentence, or the table it needs, could not be fetched. Nothing was read, written down or sent: whoever said it still has the words. The page knows it by its name (apps/web/src/say/say.ts). */
export class NotRead extends Error { override name = 'NotRead'; }
