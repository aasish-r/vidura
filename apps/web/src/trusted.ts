// The page's policy lets a script address be used only if it went through here, and here only our own files pass.
// Workers and the service worker are the two places that need it.
type Policy = { createScriptURL(url: string): string };
const types = (globalThis as { trustedTypes?: { createPolicy(name: string, rules: Policy): Policy } }).trustedTypes;

const rules: Policy = {
  createScriptURL(url) {
    const full = new URL(url, document.baseURI);
    if (full.origin !== location.origin) throw new TypeError('not one of our files');
    return full.href;
  },
};
const policy = types?.createPolicy('vidura', rules) ?? rules;
export const ownScript = (url: string) => policy.createScriptURL(url);
