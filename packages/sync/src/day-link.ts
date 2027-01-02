/** An invite into a group waits for one day, also while nobody of the two has Vidura open (docs/decisions/279), and one tap lets in whoever answered it (284). The owner said yes to both on 2 January 2027. The server goes online before the app: it takes links of a day and of ten minutes.
 *  Off again, no page says anything of a day, and the server refuses both the longer wait and the call that ends it. A test can ask for that: `globalThis.DAY_LINK = false`.
 *  Linking a person's own second device has nothing to do with this and stays at ten minutes. */
export const DAY_LINK: boolean = (globalThis as { DAY_LINK?: boolean }).DAY_LINK !== false;
