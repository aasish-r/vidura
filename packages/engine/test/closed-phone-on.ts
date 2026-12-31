// Imported first by a test of what is switched off for people (docs/decisions/235): here a closed phone hears of other devices.
(globalThis as { CLOSED_PHONE?: true }).CLOSED_PHONE = true;
