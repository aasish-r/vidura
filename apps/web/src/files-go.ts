// THE SWITCH for files in the cloud (decision 191), off: a file stays on the device where it was handed over, until the owner has seen it work and the page about privacy says so.
// Whoever turns it on writes the two sentences of decision 191 into privacy.html with it: privacy.test.ts is red until both are done. What lies at the server already opens on every device either way.
// `localStorage.files = 'try'` turns it on in one browser, for the tests and for whoever wants to see it.
export const FILES_GO: boolean = false;
export const filesGo = (): boolean => { try { return FILES_GO || localStorage.getItem('files') === 'try'; } catch { return FILES_GO; } };
