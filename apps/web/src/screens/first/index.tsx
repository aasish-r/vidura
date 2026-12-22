// The first minute: how to address someone, and the first sentence. Not built yet, so a new life opens on its empty day.
// To show it: in app.tsx, draw it for today while `status.first` is true.
// Two things that are settled on the board and belong here:
// - Safari on an iPhone: offer the Home Screen icon before the first sentence, because the icon opens an empty app of its own.
//   "Just try it here" stays possible and says what it means.
// - The fingerprint refused in a browser: "If you stay away for a week, this browser may clear your days, and nobody can
//   bring them back." Then offer the paper key.
// An invite opens `/i#CODE` and a second device `/link#SECRET`. Read `location.pathname` and the hash before anything navigates;
// the router takes both for the day and leaves the address alone until then.
export {};
