// The questions of suite.ts once more, with the switch for a closed phone on (docs/decisions/248).
(globalThis as { CLOSED_PHONE?: true }).CLOSED_PHONE = true;
export {};
await import('./server.test.ts');
