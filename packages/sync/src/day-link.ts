/** An invite into a group waits for one day, also while nobody of the two has Vidura open (docs/decisions/276). The owner said yes on 2 January 2027. Off until the lead says that the release before it is out: then no page says
 *  anything of a day, and the server refuses both the longer wait and the call that ends it. The server goes online before the app. A test asks for it with `globalThis.DAY_LINK = true`.
 *  Linking a person's own second device has nothing to do with this and stays at ten minutes. */
export const DAY_LINK: boolean = (globalThis as { DAY_LINK?: boolean }).DAY_LINK === true;
