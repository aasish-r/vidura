// Medicines are not open for this person (packages/engine/src/opens.ts has the one switch, and `Me.noMedicines` is its word here).
// A file of its own, fetched only when a medicine may be in it.
/** `kept`: the words lie in Notes. A question is only answered. */
export const notReadyLine = (kept: boolean): string => `I am not ready for medicines yet. Please keep the alarm you have for them.${kept ? ' Your words are in Notes.' : ''}`;
