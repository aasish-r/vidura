/** Where the built app is served to the tests. Breaks run several side by side, each with a port of its own. */
export const PORT = Number(process.env.PORT ?? 4173), SITE = `http://localhost:${PORT}`;
