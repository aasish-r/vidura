// All that rings in a closed browser once more, with TO_THE_MINUTE turned off (docs/decisions/187): "it rings at its own minute" says there what is different. Our server is told of no hour more finely than five minutes, and nothing else is different.
(globalThis as { TO_THE_MINUTE?: boolean }).TO_THE_MINUTE = false;
export {};
await import('./browser-rings.test.ts');
