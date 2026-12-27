// What is said may be the bank's payment already. Fetched only when money is said and a mail or a statement stands on record: nobody else's sentence pays for it.
export { explain } from '@vidura/money';
export const bankHasIt = (shop: string, figure?: string) => `Your bank has told me of it already${shop ? `, as ${shop}` : ''}${figure ? `, and there it is ${figure}` : ''}. It stands once${figure ? ', with that figure' : ''}.`;
