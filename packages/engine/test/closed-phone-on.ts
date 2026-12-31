// Imported first by a test of what is switched off for people (docs/decisions/237): here a closed phone hears of other devices.
(globalThis as { CLOSED_PHONE?: true }).CLOSED_PHONE = true;
