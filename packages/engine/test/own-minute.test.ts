// All that rings in a closed browser once more, with the switch TO_THE_MINUTE on (docs/decisions/187): "it rings at its own minute once the switch is on" says there what is different, and nothing else may be.
(globalThis as { TO_THE_MINUTE?: true }).TO_THE_MINUTE = true;
export {};
await import('./browser-rings.test.ts');
