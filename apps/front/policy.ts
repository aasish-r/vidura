/** What a page of ours may do. Only our own files run, nothing is sent anywhere else, and a string becomes a script or HTML only
 *  through the one policy the app makes, called `vidura`. The app's own build tests itself under this, so there is one copy. */
export const POLICY = [
  "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "font-src 'self'", "img-src 'self' blob:", "connect-src 'self'",
  "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'", "require-trusted-types-for 'script'", 'trusted-types vidura',
].join('; ');

const also = (addresses: string): string => POLICY.replace("connect-src 'self'", `connect-src 'self' ${addresses}`);
/** At /calendar alone, where the page comes back from Google with the leave to see the calendar: it may also ask for the events, at that one address, and give the leave back (docs/decisions/200). */
export const AT_CALENDAR = also('https://www.googleapis.com/calendar/v3/calendars/primary/events https://oauth2.googleapis.com/revoke');
/** At /g alone, for the way in with a Google account (issue 171): the files of the person's own Drive, of which the leave reaches only this app's hidden folder. */
export const AT_WAY = also('https://www.googleapis.com/drive/v3/files https://www.googleapis.com/drive/v3/files/ https://www.googleapis.com/upload/drive/v3/files');
/** At /m alone, where the page comes back from Google with the leave to read mail: it may also speak to Gmail, and give the leave back (docs/decisions/170). */
export const AT_MAIL = also('https://gmail.googleapis.com https://oauth2.googleapis.com/revoke');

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
  'Permissions-Policy': ['microphone=(self)', 'publickey-credentials-get=(self)', 'publickey-credentials-create=(self)', ...[
    'accelerometer', 'autoplay', 'bluetooth', 'browsing-topics', 'camera', 'captured-surface-control', 'clipboard-read', 'compute-pressure', 'digital-credentials-create', 'digital-credentials-get', 'display-capture', 'encrypted-media', 'fullscreen', 'gamepad', 'geolocation', 'gyroscope', 'hid', 'identity-credentials-get',
    'idle-detection', 'keyboard-map', 'language-detector', 'language-model', 'local-fonts', 'local-network', 'local-network-access', 'magnetometer', 'midi', 'otp-credentials', 'payment', 'picture-in-picture', 'private-state-token-issuance', 'private-state-token-redemption', 'screen-wake-lock', 'serial', 'speaker-selection', 'storage-access', 'summarizer', 'translator', 'usb', 'web-app-installation', 'window-management', 'xr-spatial-tracking',
  ].map((f) => `${f}=()`)].join(', '),
  // No other site may load our files into a page of its own.
  'Cross-Origin-Resource-Policy': 'same-origin',
};
