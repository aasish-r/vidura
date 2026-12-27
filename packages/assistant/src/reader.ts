// The on-device reader: no model, no network. It returns the shape the model returns, or null when it is not sure.
//   command: the whole sentence is one of a closed list. Safe to act on at once, online or not.
//   pattern: a shape such as "lunch 400". Used only when the model cannot be reached, marked "as heard", and read again later,
//            because shapes are fooled by sentences nobody thought of (evals/assistant/traps.txt).

/** Things only the app can open or start. The engine turns each into a page or a command. */
export type Opens = 'could' | 'leaves' | 'reads' | 'known' | 'export' | 'forgetEverything' | 'person';


// ---- Commands



// ---- Patterns





