# Reminders by place: what the platforms allow

Read on 23 December 2026. Always assumed: an exact alarm stands behind every place reminder.

- **documented** = official docs or official source code say so. **documented (code)** = we read the Android 16 source; a phone maker may differ.
- **reported** = somebody else says so. **guessed** = our inference.
- Nothing here was measured by us: every word **documented** is a page that was read, by an agent of team PL1. PL1 itself opened again Google's pages on background location and on the change of January 2027. The last sections list what to test and which pages would not open.

## 1. Android: two ways to draw a circle

G = Google Play services `GeofencingClient`. P = the platform's `LocationManager.addProximityAlert`.

| Question | G | P |
|---|---|---|
| Smallest sensible circle | 100 to 150 m. Wi-Fi accuracy is usually 20 to 50 m; without Wi-Fi it can be hundreds of metres to kilometres. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | No advice. The code uses the larger of our radius and the current accuracy, so a poor fix can count as "inside". **documented (code)** [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java) |
| Delay | Usually under 2 min; about 2 to 3 min on average in the background; up to 6 min after lying still. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | Looks for a new position at a gap of 30 min (default) up to 2 h, longer when far away. Positions other apps ask for may arrive sooner (**guessed**). **documented (code)** [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java), [P gap](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/injector/SystemSettingsHelper.java) |
| Doze | No figure given. Doze does no Wi-Fi scans. **documented** [doze](https://developer.android.com/training/monitoring-device-state/doze-standby). Late events in deep doze: **guessed** | Same; worse, because it asks rarely. **guessed** |
| Battery | "Optimized for minimizing power use"; a slower response setting (for example 5 min) saves more. **documented** [limits](https://developer.android.com/about/versions/oreo/background-location-limits), [Builder](https://developers.google.com/android/reference/com/google/android/gms/location/Geofence.Builder) | No statement found. Rare checks should be cheap. **guessed** |
| Number of circles | 100 per app and device user. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | No limit in docs or in the class we read. **documented (code)** [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java) |
| "Stayed for a while" (dwell) | Yes, `setLoiteringDelay`; fires about that long after entry, not if the person leaves first. **documented** [Builder](https://developers.google.com/android/reference/com/google/android/gms/location/Geofence.Builder) | No, only in and out. **documented** [LocationManager](https://developer.android.com/reference/android/location/LocationManager) |
| Already inside when added | On by default for ENTER and DWELL: being inside already counts (DWELL after its delay). Can be changed. **documented** [Request](https://developers.google.com/android/reference/com/google/android/gms/location/GeofencingRequest.Builder) | Also fires "entering" on the first position inside; there is no switch. **documented (code)** [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java) |
| Permission | Precise plus background. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | Precise. **documented** [LocationManager](https://developer.android.com/reference/android/location/LocationManager). Without background it should pause while the app is closed: **guessed** from [P permission](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/injector/LocationPermissionsHelper.java) |

### What survives

| Event | G | P |
|---|---|---|
| Restart of the phone | Lost, add again at boot. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | Held in memory only, so lost. **guessed** from [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java) |
| Update of our app | **Sources disagree.** The reference says circles are removed on upgrade. [Client](https://developers.google.com/android/reference/com/google/android/gms/location/GeofencingClient) The guide does not list it. [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) Add again after every update. | Unknown. Add again anyway. **guessed** |
| Force stop | Removed. **documented** [Client](https://developers.google.com/android/reference/com/google/android/gms/location/GeofencingClient). From Android 15 all our pending intents are cancelled until a person opens or uses the app, then a boot message arrives. **documented** [A15](https://developer.android.com/about/versions/15/behavior-changes-all) | Same rule for pending intents on 15 and later. **documented** [A15](https://developer.android.com/about/versions/15/behavior-changes-all). On 13 and 14: test |
| Location off, then on | Error "not available" when location, or Location Accuracy, is off; circles must be added again. **documented** [Codes](https://developers.google.com/android/reference/com/google/android/gms/location/GeofenceStatusCodes), [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | Pauses while off, continues when on. **documented (code)** [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java) |
| Play services data cleared | Lost. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing). No message to us is described, so check at each app start (**guessed**) | Not stored there. **guessed** |
| Play services updated or killed | Restored. **documented** [guide](https://developer.android.com/develop/sensors-and-location/location/geofencing) | Not stored there. **guessed** |
| Battery saver | Depends on the phone: no change, GPS off with screen off, everything off with screen off, foreground only, or slowed. **documented** [PowerManager](https://developer.android.com/reference/android/os/PowerManager) | Same |

A force stop also cancels alarm intents on Android 15 and later (follows from [A15](https://developer.android.com/about/versions/15/behavior-changes-all); **guessed** for our alarm). The alarm is no net under a force stop.

### Library, Google's view, phones without Google

- **Size.** `play-services-location` 21.4.0 is a 272 KB AAR; `base` 18.9.0 is 615 KB, `basement` 18.9.0 439 KB, `tasks` 18.4.0 100 KB. It also needs Kotlin coroutines. **documented** (file sizes on Google's Maven, [pom](https://dl.google.com/dl/android/maven2/com/google/android/gms/play-services-location/21.4.0/play-services-location-21.4.0.pom)). Added size after shrinking: test.
- **What Google sees.** Google's SDK disclosure page covers only base, basement, tasks and licences, and says those collect no end-user data. We found no entry for the location library. **documented** gap [disclosure](https://developers.google.com/android/guides/play-data-disclosure). So we cannot say what happens to the coordinates of a circle.
- With Location Accuracy on, Google regularly collects nearby wireless signals and sensor data under rotating identifiers not tied to an account. It is a phone setting; our app does not switch it. **documented** [accuracy](https://support.google.com/android/answer/3467281?hl=en)
- G needs that setting on (**documented** [Codes](https://developers.google.com/android/reference/com/google/android/gms/location/GeofenceStatusCodes)). P does not say so.
- **P is not "without Google".** It asks the phone's fused provider for positions. **documented (code)** [P code](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android16-release/services/core/java/com/android/server/location/geofence/GeofenceManager.java). On phones with Google services that is probably Google's. **guessed**
- **microG:** geofencing is not implemented. **documented** by that project ([status](https://github.com/microg/GmsCore/wiki/Implementation-Status); its [code](https://raw.githubusercontent.com/microg/GmsCore/master/play-services-location/core/src/main/kotlin/org/microg/gms/location/manager/LocationManagerInstance.kt) only logs the call and never answers).
- **No Google services:** the open-source app Tasks.org falls back to the platform's circles, and warns that some devices may not support them. **reported** [Tasks.org](https://tasks.org/docs/location). Without a network location source, P has only GPS, weak indoors. **guessed**

## 2. The home Wi-Fi as a second sign

| State of our app | What we get |
|---|---|
| Open | Name (SSID) and access point (BSSID) through `NetworkCallback` with `FLAG_INCLUDE_LOCATION_INFO`. Needs precise location and location switched on. Without the flag both are blanked, since Android 12. **documented** [callback](https://developer.android.com/reference/android/net/ConnectivityManager.NetworkCallback), [WifiInfo](https://developer.android.com/reference/android/net/wifi/WifiInfo) |
| In the background, process alive | Same callback. Probably needs "Allow all the time". **guessed** |
| Closed | A normal callback ends with the app. A `PendingIntent` registration can outlive it. **documented** [CM code](https://android.googlesource.com/platform/packages/modules/Connectivity/+/refs/heads/android16-release/framework/src/android/net/ConnectivityManager.java) |

- **The PendingIntent carries no Wi-Fi name.** It holds only the network and our request. The flag belongs to `NetworkCallback`. Asking `getNetworkCapabilities(network)` afterwards always returns a blanked copy. **documented (code)** [CS code](https://android.googlesource.com/platform/packages/modules/Connectivity/+/refs/heads/android16-release/service/src/com/android/server/ConnectivityService.java)
- **It fires once per registration**, and only for "available", never for "lost". **documented (code)** [CS code](https://android.googlesource.com/platform/packages/modules/Connectivity/+/refs/heads/android16-release/service/src/com/android/server/ConnectivityService.java). We must register again, and not while still connected or it will probably fire at once (**guessed**).
- A way round: the receiver calls the old `WifiManager.getConnectionInfo()`. Deprecated, but documented as still usable, and it unblanks the name if location permission is held and location is on. **documented (code)** [WM code](https://android.googlesource.com/platform/packages/modules/Wifi/+/refs/heads/android16-release/framework/java/android/net/wifi/WifiManager.java), [Wi-Fi service code](https://android.googlesource.com/platform/packages/modules/Wifi/+/refs/heads/android16-release/service/java/com/android/server/wifi/WifiServiceImpl.java). That it works with the app closed is **guessed**.
- `NEARBY_WIFI_DEVICES` (Android 13) does not help. It covers hotspot, Wi-Fi Direct, Aware and ranging. Declared "never for location", it must not be used to infer a place. **documented** [Wi-Fi permissions](https://developer.android.com/develop/connectivity/wifi/wifi-permissions)
- So home Wi-Fi saves no permission. "Some Wi-Fi connected" without a name needs none, but any café matches.
- Android 13 to 16: we compared no Wi-Fi code between versions. The rules above are documented from 12 on.

### Signs without location permission

| Sign | What is known |
|---|---|
| Charger plugged in | [Intent](https://developer.android.com/reference/android/content/Intent) docs suggest a manifest receiver works; the [exceptions](https://developer.android.com/develop/background-work/background-tasks/broadcasts/broadcast-exceptions) list leaves it out. Sources disagree. A job with "requires charging" is the other way. **documented** [JobInfo](https://developer.android.com/reference/android/app/job/JobInfo.Builder). Weak sign of home |
| Bluetooth device connects | Wakes a closed app: the broadcast is on the exceptions list. **documented** [exceptions](https://developer.android.com/develop/background-work/background-tasks/broadcasts/broadcast-exceptions). Needs `BLUETOOTH_CONNECT`. **documented** [Bluetooth](https://developer.android.com/reference/android/bluetooth/BluetoothDevice). A car says "left the car", a speaker says "home". |
| Companion device | Pairing needs no location permission, but location must be switched on; presence events arrive when a paired Bluetooth device comes or goes. The older calls are deprecated in 16. **documented** [companion](https://developer.android.com/develop/connectivity/bluetooth/companion-device-pairing). For a home speaker: heavy, and odd to explain (**guessed**). |

## 3. The permission question, step by step

1. **Ask for approximate and precise together, for use while the app is open.** Since Android 12 the person picks Precise or Approximate, and "While using the app" or "Only this time". **documented** [runtime](https://developer.android.com/develop/sensors-and-location/location/permissions/runtime)
2. **Explain background use in our own screen.** Name the feature, use the phone's own label (`getBackgroundPermissionOptionLabel()`), offer a "no" that leaves the app working. **documented** [background](https://developer.android.com/develop/sensors-and-location/location/permissions/background)
3. **Ask for background alone.** Asked together with step 1, the system ignores the request and grants neither. **documented** [A11](https://developer.android.com/about/versions/11/privacy/location)
4. **The person chooses "Allow all the time" on a settings page.** The dialog has no such button since Android 11. **documented** [background](https://developer.android.com/develop/sensors-and-location/location/permissions/background)
5. **Read the permissions again on return** and add the circle only if both are there. (**guessed** good practice)

| Case | Result |
|---|---|
| Approximate only | Positions within about 3 square km, in the background too. **documented** [background](https://developer.android.com/develop/sensors-and-location/location/permissions/background), [permissions](https://developer.android.com/develop/sensors-and-location/location/permissions). Circles need precise. **documented** [Client](https://developers.google.com/android/reference/com/google/android/gms/location/GeofencingClient) |
| Only while using | G needs background as well and has an error for a missing permission. **documented** [Client](https://developers.google.com/android/reference/com/google/android/gms/location/GeofencingClient), [Codes](https://developers.google.com/android/reference/com/google/android/gms/location/GeofenceStatusCodes). Tell the person the alarm will do the work. |
| Changed from precise to approximate later | The system restarts our process. **documented** [runtime](https://developer.android.com/develop/sensors-and-location/location/permissions/runtime) |
| Taken away later | Our process ends for a one-time permission. **documented** [requesting](https://developer.android.com/training/permissions/requesting). Whether G drops the circle silently is not described: test |
| Only this time | Ends shortly after we leave the screen, or with a foreground service started while visible. **documented** [requesting](https://developer.android.com/training/permissions/requesting) |
| App unused for a few months | Permissions reset. Targeting 12 or later on Android 12 or later: no background jobs or alerts either. Alarms are not restored for us. The person can exempt the app. **documented** [hibernation](https://developer.android.com/topic/performance/app-hibernation) |

**New by version**

- **14:** each foreground service declares a type; "location" cannot start from the background without the background permission. **documented** [types](https://developer.android.com/develop/background-work/services/fgs/service-types)
- **15:** force stop, see section 1. **documented** [A15](https://developer.android.com/about/versions/15/behavior-changes-all)
- **16:** no location permission change on the [A16](https://developer.android.com/about/versions/16/behavior-changes-all) page for all apps. The [page for apps that target 16](https://developer.android.com/about/versions/16/behavior-changes-16) names none either.
- **17** (out since June 2026): a location button for one-time precise access, a visible sign whenever an app reads location, approximate areas sized by population, a redrawn dialog. **documented** [A17 location](https://developer.android.com/blog/posts/redefining-location-privacy-new-tools-and-improvements-for-android-17). Whether a geofence shows the sign: test.

## 4. Google Play

**To use location in the background** (all **documented** in [background policy](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en))

- It must serve the main purpose of the app and bring a clear benefit.
- A form in Play Console, naming **one** feature. Naming several leads to rejection.
- A video, ideally 30 seconds or less: the feature, our notice, the system question.
- A notice inside the app, in normal use, just before the system question; also in the store text and on the website. Required: the word "location", a phrase such as "when the app is closed", every feature that uses it.
- Recommended words: "[This app] collects location data to enable ["feature"] even when the app is closed or not in use."
- A privacy policy in the app and in the store listing, as an active web page and not a PDF.

**Are reminders by place accepted?**

- The background policy never mentions reminders. Its good example is a child leaving an area. **documented** [background policy](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en)
- The newer page on precise location lists "Area specific actions" with the example "Sending a reminder when they arrive at the grocery store". This is a choice in the form, not a promise. **documented** [precise policy](https://support.google.com/googleplay/android-developer/answer/17033915?hl=en)
- We found no published acceptance or refusal of a reminder app. Our risk is "main purpose", as place is one trigger among many. **guessed**
- **Refused** means updates may be blocked and the app may be removed. One can correct and send again, or take the permission out. **documented** [background policy](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en)

**Changes on 27 January 2027**

- **Geofencing stops being an approved reason for a foreground service.** Play points to the Geofence API. **documented** [deadlines](https://developer.android.com/distribute/play-policies). An own service watching the circle is therefore no way out.
- **Precise location needs its own declaration.** The deadlines page ties this to apps that target Android 17; the help page says all apps that ask for precise location. **Sources disagree** [deadlines](https://developer.android.com/distribute/play-policies), [precise policy](https://support.google.com/googleplay/android-developer/answer/17033915?hl=en). Plan for it.
- Apps that target 17 must use the location button for one-time needs such as "set home here". It does not serve the background. **documented** [precise policy](https://support.google.com/googleplay/android-developer/answer/17033915?hl=en)

**Without background location**

| Way | Limit |
|---|---|
| Notification with a button "I am back" | No location at all. Needs a tap. Works on every phone. |
| Location service while in use | Started by a tap, ended when the task is done. **documented** [background policy](https://support.google.com/googleplay/android-developer/answer/9799150?hl=en). Watching for home this way runs into the January rule. |
| Service from a notification button | Such a tap is an exemption that lets it read location with "while using" only. **documented** [while-in-use](https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start) |
| Activity recognition | Reports "stopped driving", not "at home". Own permission, Google library. **documented** [transitions](https://developer.android.com/develop/sensors-and-location/location/transitions) |

## 5. Browser and iPhone

- **Web:** positions go only to a visible page. **documented** [Geolocation](https://www.w3.org/TR/geolocation/). A secure page and the person's consent are needed. **documented** [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API)
- **Web geofencing was dropped:** the W3C ended it as a Note in May 2017. **documented** [W3C geofencing](https://www.w3.org/TR/geofencing/)
- **Safari:** we found no page of its own on this. Same limit expected: **guessed** from the standard.
- So the web page can store "when I get home" but only the time can ring, or a tap on "I am back".
- **iPhone, a native app only:** 20 areas per app; the system can start a closed app; after a restart, only once the phone is unlocked. **documented** [Core Location](https://developer.apple.com/documentation/corelocation/monitoring-the-user-s-proximity-to-geographic-regions). An older Apple guide says to expect about 200 m and at least 20 seconds beyond the line, and no event if already inside. **documented**, archived [old guide](https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/LocationAwarenessPG/RegionMonitoring/RegionMonitoring.html)

## 6. How others do it

| App | How one asks for a place | Falls back to a time? |
|---|---|---|
| Google Assistant | Announced as going away in 2022. **reported** [9to5 2022](https://9to5google.com/2022/06/01/google-assistant-location-reminders/) | Offered time reminders or routines instead |
| Google Keep, Tasks | "You can no longer create or get location-based reminders." The old place stays as text. **documented** [Tasks help](https://support.google.com/tasks/answer/16540694?hl=en-GB) | No |
| Apple Reminders | Location button, arriving or leaving, adjustable area; home and work from the contact card. **documented** [Apple](https://support.apple.com/en-us/102484) | Page does not say |
| Todoist | Search an address, arrival or departure. The Android help allows "all the time" or "only while using". **documented** [Todoist](https://todoist.com/help/articles/use-location-reminders-in-todoist-uGcwH2AJ6) | None described. Full-screen alarms are for time reminders only |
| Any.do | Saved places, arrive or leave; can repeat until done. **documented** [Any.do](https://support.any.do/en/articles/8635391-location-reminders) | **No: a task has either a time or a place** |
| TickTick | Address or current place, adjustable circle. **documented**, from 2013, may be old [TickTick](https://blog.ticktick.com/2013/10/28/location-reminder/) | Not a fallback, but its post advises adding a time as well |

**What people complain about**

- A Galaxy S23 owner allowed location and got no reminder; the thread also mentions crashes and deep sleep. **reported** [Samsung thread](https://us.community.samsung.com/t5/Galaxy-S23/Samsung-reminder-with-location-allowed-is-not-working/m-p/2630417)
- A maker of home devices says Android's battery saving delays its geofences. No figures. **reported** [AirHome](https://support.asairhome.com/hc/en-us/articles/360043085631-Delays-with-Geofencing-and-Automation-Triggering)
- A reader calls the loss in Keep disappointing, as the feature was in frequent use. **reported** [9to5 2025](https://9to5google.com/2025/09/06/google-keep-tasks-switch-locaton/)
- Any.do itself tells people to exempt it from battery saving. **documented** [Any.do](https://support.any.do/en/articles/8635391-location-reminders)
- We found no trustworthy figures on how often a circle fails.

## 7. To measure on a device

1. Minutes from front door to message, G and P, 100, 150 and 250 m; walking, by car, phone still for hours. At least Pixel, Samsung, Xiaomi.
2. False "home" next door, and circles that flap at the edge.
3. After restart, app update, force stop, location off and on, battery saver, cleared Play services data: does the circle live, does the alarm ring?
4. Permission changed to approximate or "while using" with a circle set: is there any error?
5. Wi-Fi with the app closed: does the message come once, can the receiver read the name, what happens on registering again?
6. P on a phone without Google services, with and without a network location source.
7. Does Android 17 show the location sign when a circle fires? Charger broadcast with the app closed?
8. Battery over two days with one circle; growth of our APK.

## What this means for us

- **The hour is the promise and the place is a bonus.** Few apps have both. Ours always says both.
- **Google's circle or none.** The platform's own may look only every half hour to two hours: for "when I get home" that is no better than the hour. On a phone without Google services the hour rings and the answer says so.
- **No location service of our own.** Google Play ends that way on 27 January 2027.
- **The first look rings nothing.** Both kinds say "inside" at once when somebody is at home already.
- **Set the circles again** after a restart, an update, an opening of the app, and when location comes back.
- **The Wi-Fi saves no permission, and while the app is closed Android tells only of joining, never of losing.** So "gone for an evening" can only come from two looks at least half an hour apart, not from an event.
- **If Google Play says no,** we lose only the ring that comes by itself. "I am back" as a button on a notice needs no permission at all. It stays for that case.
- Whoever sets a circle hands it to Google's service on the phone. **We found no page that says what Google does with it,** and the privacy page has to say exactly that.

## Could not open

Samsung developer forum on late geofences (Android 12), SamMobile, Samsung's own guide, MacRumors, Apple's forum, one Stack Overflow question on failures on several brands. Search excerpts from these mention delays of minutes; not used as evidence above.
