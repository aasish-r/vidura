// The first word for an app or a site is a guess, and it is made here, for Vidura and for the small window of the extension alike (#185, #189).
export type AppWord = 'takes' | 'useful' | 'none';
const BY_KIND: Record<string, AppWord> = { social: 'takes', game: 'takes', video: 'takes', productivity: 'useful', maps: 'none', audio: 'none' };
/** Well-known apps that may give Android no kind. Whatever is not here and gives none does not count until the person says so. */
/** Messages are how people reach each other, whatever Android calls them. */
const MESSAGES = new Set(['com.whatsapp', 'com.whatsapp.w4b', 'org.telegram.messenger', 'org.thoughtcrime.securesms', 'com.google.android.apps.messaging']);
const KNOWN: Record<string, AppWord> = Object.fromEntries('com.instagram.android com.instagram.barcelona com.facebook.katana com.facebook.lite com.zhiliaoapp.musically com.snapchat.android com.twitter.android com.reddit.frontpage com.pinterest com.google.android.youtube com.netflix.mediaclient com.amazon.avod.thirdpartyclient in.startv.hotstar com.jio.media.ondemand com.discord tv.twitch.android.app in.mohalla.sharechat in.mohalla.video'.split(' ').map((id) => [id, 'takes' as const]));
export const guessOf = (id: string, kind?: string): AppWord => (MESSAGES.has(id) ? 'useful' : undefined) ?? BY_KIND[kind ?? ''] ?? KNOWN[id] ?? 'none';
