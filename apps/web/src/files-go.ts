// THE SWITCH for files in the cloud (decision 191), on since 27 December 2026 by the owner's word: a file goes out locked, and opens on every device of the person. Off, it stays on the device where it was handed over.
// The page about privacy says the one or the other: privacy.test.ts is red until both agree. What lies at the server already opens on every device either way.
// While it is off, `localStorage.files = 'try'` turns it on in one browser.
export const FILES_GO: boolean = true;
export const filesGo = (): boolean => { try { return FILES_GO || localStorage.getItem('files') === 'try'; } catch { return FILES_GO; } };
