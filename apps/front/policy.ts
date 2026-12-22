/** What a page of ours may do. Only our own files run, nothing is sent anywhere else, and a string becomes a script or HTML only
 *  through the one policy the app makes, called `vidura`. The app's own build tests itself under this, so there is one copy. */
export const POLICY = [
  "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "font-src 'self'", "img-src 'self' blob:", "connect-src 'self'",
  "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'", "require-trusted-types-for 'script'", 'trusted-types vidura',
].join('; ');

/** On every file. */
export const HEADERS: Record<string, string> = {
  'Content-Security-Policy': POLICY,
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  // A page that opened this one keeps no hold on its window, and cannot send it to a lookalike later. The app opens no window that has to talk back.
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000',
  // The microphone is for speaking to Vidura, and passkeys are the lock. Everything else a page could ask for is off.
  'Permissions-Policy': 'camera=(self), microphone=(self), publickey-credentials-get=(self), publickey-credentials-create=(self), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), browsing-topics=()',
};
