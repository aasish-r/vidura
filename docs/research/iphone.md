# What an iPhone allows, and what not

For [#139](https://github.com/aasish-r/vidura/issues/139). Read on 25 December 2026, from Apple's own pages and, for the web view's storage, WebKit's. **Documented** stands there. **Unknown** means that no page of Apple's says it, so only trying it can. What the simulator showed will stand in a decision of its own.

## Ringing

| Question | Answer | |
| --- | --- | --- |
| Does it ring with the app closed? | Yes. The system delivers a local notification itself; the app need not run. | documented: [scheduling](https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app) |
| How many may wait? | **64.** The system keeps the soonest and discards the rest. | documented, for the older kind of notification: [UILocalNotification](https://developer.apple.com/documentation/uikit/uilocalnotification). The page of today's kind names no number |
| To the minute? | A trigger is "at a specific date and time". There is no exact and inexact kind, as on Android, and no leave of its own for it. | documented: [calendar trigger](https://developer.apple.com/documentation/usernotifications/uncalendarnotificationtrigger) |
| Does code of ours run when it rings? | **No.** So everything is handed over beforehand, words included, and nothing can be decided at that minute. | documented, same page |
| And when a button is pressed? | Yes. The system starts the app without a screen and tells it which button. | documented: [handling actions](https://developer.apple.com/documentation/usernotifications/handling-notifications-and-notification-related-actions) |
| Can the list be refilled while the app stays closed? | Not for sure. A background refresh may be asked for; "the system doesn't guarantee launching the task at the specified date". | documented: [earliestBeginDate](https://developer.apple.com/documentation/backgroundtasks/bgtaskrequest/earliestbegindate) |
| When is leave asked? | Once. After a no, only the phone's settings change it. | documented: [asking](https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications) |
| Through a Focus, or the summary? | Only as "time sensitive". That is a capability of a paid membership, and the person can switch it off. | documented: [level](https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel/timesensitive), [capabilities](https://developer.apple.com/help/account/reference/supported-capabilities-ios) |
| With the phone on silent? | A notification does not sound then. A real alarm does, by AlarmKit from iOS 26, with a question of its own. Critical alerts need Apple's special leave. | documented: [AlarmKit](https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit), [critical](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.usernotifications.critical-alerts) |
| After a restart, before the first unlock? | | unknown |

## The locked screen

- An app cannot give two texts, one for locked and one for open. It gives one text, and a **placeholder** that stands there when previews are hidden. [documented](https://developer.apple.com/documentation/usernotifications/unnotificationcategory/hiddenpreviewsbodyplaceholder)
- The person chooses when previews show: always, when unlocked, never. The app can read which, and cannot set it. [documented](https://developer.apple.com/documentation/usernotifications/unshowpreviewssetting)
- **So "a reminder, 16:21" alone on a locked screen is ours to keep:** where previews show "always", only those words may be handed over. If somebody changes the setting later, that counts from the next time Vidura writes its list.
- **What stands in the clear in iOS's own store, for each of the next 64:** the name of the thing ("Water the plants"), its hour, the words of its buttons, the line for a locked screen, and our own ids. Never an amount or an illness. A tablet is "Tablet, 08:00" there too, with one exception: where two ring at the same minute, the name of each medicine stands with it, or somebody would mark the wrong one. Where previews show on a locked phone, no name is there at all. How iOS locks that store is **unknown**.
- Only the short line for everybody would be possible as well. Then an open phone says "A reminder, 16:21" and not what it is about, until Vidura is opened.
- A button may ask for an unlocked phone first. [documented](https://developer.apple.com/documentation/usernotifications/unnotificationactionoptions/authenticationrequired)

## Keys and storage

| Question | Answer | |
| --- | --- | --- |
| Where do keys lie? | In the keychain. "When unlocked, this device only" is not carried to another phone by a backup. | documented: [accessibility](https://developer.apple.com/documentation/security/ksecattraccessiblewhenunlockedthisdeviceonly) |
| Behind a face or a finger? | Yes, and the item is gone when a finger is added or Face ID is set up anew: the same rule as on Android ([031](../decisions/031-keys-on-the-phone.md)). | documented: [biometryCurrentSet](https://developer.apple.com/documentation/security/secaccesscontrolcreateflags/biometrycurrentset) |
| Do keys go with the app when it is deleted? | We must expect that they stay, and clear them at a first start. | unknown: no page of Apple's promises either |
| Can the web view's store be cleared by the system? | It can: over a limit of 20% of the disk for apps that are no browser, or when space is short. An origin may ask to be kept. | documented by [WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/) |
| Is it in a backup? | Unless it is marked as left out. | documented: [isExcludedFromBackup](https://developer.apple.com/documentation/foundation/urlresourcevalues/isexcludedfrombackup) |
| A secret on the clipboard? | It can end by itself after a time, and be kept from the person's other devices. | documented: [expiry](https://developer.apple.com/documentation/uikit/uipasteboard/optionskey/expirationdate), [local only](https://developer.apple.com/documentation/uikit/uipasteboard/optionskey/localonly) |

## Passkeys

- They work in an app, and in its web view, only for an address that is tied to the app: a right in the app **and** a file at the address that names the app with the number of Apple's team. [documented](https://developer.apple.com/documentation/authenticationservices/supporting-passkeys)
- **So there is none before there is an account.** In the simulator we can build it and not prove it.
- The value that opens the vault (PRF) is there from iOS 18. [documented](https://developer.apple.com/documentation/authenticationservices/asauthorizationpublickeycredentialprfassertioninput-swift.struct)
- The right to use passkeys of any address is for web browsers only. Not for us. [documented](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.web-browser.public-key-credential)

## Handing something over

- An app that names the kinds of file it [opens](https://developer.apple.com/documentation/bundleresources/information-property-list/cfbundledocumenttypes) gets [a copy](https://developer.apple.com/documentation/bundleresources/information-property-list/lssupportsopeningdocumentsinplace). This needs no second program and no account. Whether Photos offers us that way too is **unknown**.
- A share extension is a program of its own. It reaches the app only through a shared folder, an [app group](https://developer.apple.com/documentation/xcode/configuring-app-groups), which is registered with the account.

## To testers

| | |
| --- | --- |
| **The build** | Xcode 26 or later. [documented](https://developer.apple.com/news/upcoming-requirements/) |
| **Who** | Up to 100 people of the account's own team without a review; up to 10,000 others after Apple has looked at the first build. Each build ends after 90 days. [documented](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview) |
| **The name** | Who enrols as an individual is shown in the App Store with their **legal name** as the seller. An organisation is shown with its own. [documented](https://developer.apple.com/programs/enroll/) |
| **Encryption** | Each upload asks about it. We bring our own, so the answer is not "none", and the person who holds the account gives it. [documented](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations) |

## What follows for Vidura

1. **The next 64 rings are handed over, the soonest first.** The list is written anew at each opening and after each button. Who has more than 64 waiting and never opens Vidura gets no more after them. This is the largest difference from Android.
2. **Nothing after `until`** cannot be kept here: a ring that comes late because the phone was off comes with its old words.
3. **On a phone on silent it does not sound.** AlarmKit could mend that for the rings that matter most. It is a question for the lead, not a part of this.
4. No health, screen time, quick tile or own ear in the first version. Each says that it cannot.
