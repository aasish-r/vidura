// The whole front: static files are served by Pages, /v1/* goes to the Worker that owns the vaults.
export const onRequest = c => c.env.APP.fetch(c.request);
