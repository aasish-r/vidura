// Sites that are an app as well: "YouTube" on the phone and youtube.com at the computer are one line with one word (#189). And what kind of site a well-known one is, in Android's own words for kinds, so that the first guess of its word is made in one place (apps.ts).
export interface SiteApp { app?: string; name: string; kind?: 'social' | 'video' | 'game' | 'productivity' }
const of = (app: string, name: string): SiteApp => ({ app, name }), work = (name: string): SiteApp => ({ name, kind: 'productivity' });
export const SITES: Readonly<Record<string, SiteApp>> = {
  'youtube.com': of('com.google.android.youtube', 'YouTube'), 'instagram.com': of('com.instagram.android', 'Instagram'), 'threads.net': of('com.instagram.barcelona', 'Threads'), 'threads.com': of('com.instagram.barcelona', 'Threads'), 'facebook.com': of('com.facebook.katana', 'Facebook'),
  'tiktok.com': of('com.zhiliaoapp.musically', 'TikTok'), 'snapchat.com': of('com.snapchat.android', 'Snapchat'), 'x.com': of('com.twitter.android', 'X'), 'twitter.com': of('com.twitter.android', 'X'), 'reddit.com': of('com.reddit.frontpage', 'Reddit'), 'pinterest.com': of('com.pinterest', 'Pinterest'),
  'netflix.com': of('com.netflix.mediaclient', 'Netflix'), 'primevideo.com': of('com.amazon.avod.thirdpartyclient', 'Prime Video'), 'hotstar.com': of('in.startv.hotstar', 'Hotstar'), 'discord.com': of('com.discord', 'Discord'), 'twitch.tv': of('tv.twitch.android.app', 'Twitch'), 'sharechat.com': of('in.mohalla.sharechat', 'ShareChat'),
  'whatsapp.com': of('com.whatsapp', 'WhatsApp'), 'telegram.org': of('org.telegram.messenger', 'Telegram'),
  'docs.google.com': work('docs.google.com'), 'drive.google.com': work('drive.google.com'), 'calendar.google.com': work('calendar.google.com'), 'github.com': work('github.com'), 'gitlab.com': work('gitlab.com'), 'figma.com': work('figma.com'), 'notion.so': work('notion.so'), 'office.com': work('office.com'), 'overleaf.com': work('overleaf.com'),
};
/** The app that a site is, or one of its own. The same for whoever comes first, the phone or the computer. */
export const appOfSite = (site: string): { id: string; name: string; kind?: string } => { const s = Object.hasOwn(SITES, site) ? SITES[site] : undefined; return { id: s?.app ?? `web:${site}`, name: s?.name ?? site, ...(s?.kind ? { kind: s.kind } : {}) }; };
