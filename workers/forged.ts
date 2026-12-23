/** The same ticket with another signature: one letter of it is always another one, and it is still written as a ticket is, so that only the signature can be what is wrong with it. */
export const forged = (ticket: string): string => `${ticket.slice(0, -2)}${ticket.at(-2) === 'A' ? 'B' : 'A'}${ticket.at(-1)}`;
