# 225. "What pulled you here?" in Chrome

27 December 2026, V4, for #191. The form of what goes in and out is V3's and PL1's (222), the same as on the phone.

## The choice

- **A page of the extension stands before the site,** and goes on to the very address that was wanted. No script in pages, and no right to any address.
- **It comes in the moment somebody sets out** (`webNavigation.onBeforeNavigate`). A fast site, or one that another address sends to, can be there first; then our page takes its place a moment later. **So the site may have been asked for its page once.** Nobody has to be kept out here, so that is no harm.
- **A tab that shows the site already is never touched.** Something unsent could stand in it. The question opens in a tab beside it. "Back" goes to the tab they were in before, and the other one stays as it is.
- **Only the tab in front.** A link opened behind is asked about when somebody looks at it.
- **"Open for 5 min" holds for that site, and "I need it for this" until the focus ends.** Neither needs an answer.
- **It never fails shut.** No focus, one that is over, a script that does not answer within two seconds, a mistake of ours: the site opens. After `last` nothing is asked, though nobody may have told the extension that the focus ended.
- **What takes their time** is what their records say. For a site they have never been to, our first guess (219) counts.

## Security

- **What can be read that could not be before:** by whoever can use that browser, the name of what somebody focuses on, which sites pulled them, when, and why in their own words, until Vidura is opened, 14 days at most. By us, nothing new.
- **Who may set a focus or fetch the answers:** as in 220, only our page, for the records that connected the extension.
- **The page leads only to `http` and `https`,** and no website can open it.
- **The address that was wanted stands in the address of our page** and nowhere else of ours. Chrome's own history keeps it, as it keeps every address.
- **One permission more, `webNavigation`.** Chrome shows the same words for it as for `tabs`, which is there already.

## Weighed

- **Blocking rules (`declarativeNetRequest`).** Then not even one request goes out. But to send somebody on to our page they need a right to every address, and a rule that stays behind keeps a site shut.
- **A card over the site.** It needs a script in every page.

## Open

- A form that is sent to such a site from another one loses what was in it, if the question comes between. Signing in somewhere with an account of X or Facebook opens those sites too, and is asked about.
- A focus that begins in the extension needs a button that no drawing shows yet.

Held by: `apps/web/e2e/extension-focus.spec.ts` "what stands in it is there afterwards"
Held by: `apps/web/e2e/extension-focus.spec.ts` "it stands in nobody’s way"
Held by: `apps/extension/test/pull.test.ts` "nothing one second after its end"
