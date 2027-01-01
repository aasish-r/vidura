package day.vidura.app

import android.Manifest.permission.READ_CALENDAR
import android.Manifest.permission.WRITE_CALENDAR
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build.VERSION.SDK_INT
import android.os.ParcelFileDescriptor
import android.provider.CalendarContract.Attendees
import android.provider.CalendarContract.CALLER_IS_SYNCADAPTER
import android.provider.CalendarContract.Calendars
import android.provider.CalendarContract.Events
import android.util.Log
import android.view.View
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.MenstruationFlowRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.units.Mass
import androidx.javascriptengine.JavaScriptSandbox
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.ClassRule
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.time.LocalDate
import java.time.ZoneId

/** Against the real keystore, the real alarms and the real Health Connect. Never on somebody's own phone: before each test it empties the inbox and the ringing plan, and one of them deletes the key to the vault. */
@RunWith(AndroidJUnit4::class)
class OnTheEmulatorTest {
    companion object { @ClassRule @JvmField val only = EmulatorOnly() }
    private val test = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = test.targetContext
    private val notes = ctx.getSystemService(NotificationManager::class.java)
    private fun may(vararg permissions: String) = permissions.forEach { test.uiAutomation.grantRuntimePermission(ctx.packageName, it) }

    @Before fun empty() {
        Inbox.done(ctx, Inbox.take(ctx).mapTo(HashSet()) { it.getString("id") }); notes.cancelAll()
        File(ctx.createDeviceProtectedStorageContext().filesDir, "agenda").delete()
    }

    // ---- the page ----

    @Test fun nothingThatIsTypedIsOfferedToAPasswordManager() {
        val screen = test.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        try { assertEquals(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS, screen.bridge.webView.importantForAutofill) } finally { test.runOnMainSync { screen.finish() } }
    }

    // ---- keys ----

    @Test fun theDatabaseKeyIsMadeOnceAndIsNotInTheClear() {
        val key = Secrets.database(ctx)
        assertEquals(32, key.size); assertArrayEquals(key, Secrets.database(ctx))
        val file = File(ctx.noBackupFilesDir, "keys/database").readBytes()
        assertFalse(String(file, Charsets.ISO_8859_1).contains(String(key, Charsets.ISO_8859_1)))
    }

    @Test fun aKeyThatIsGoneIsSaidAndNeverReplacedInSilence() {
        Secrets.save(ctx, "vault", ByteArray(32) { 7 }); assertArrayEquals(ByteArray(32) { 7 }, Secrets.load(ctx, "vault"))
        val file = File(ctx.noBackupFilesDir, "keys/vault"); val whole = file.readBytes()
        file.writeBytes(whole.copyOf().also { it[20] = (it[20].toInt() xor 1).toByte() })
        assertThrows(Exception::class.java) { Secrets.load(ctx, "vault") }
        assertTrue(file.exists()); file.delete(); assertEquals(null, Secrets.load(ctx, "vault"))
    }

    // ---- inbox ----

    @Test fun factsComeBackOldestFirstAndStayUntilTheyAreDone() {
        Inbox.add(ctx, Inbox.fact("share", "text", JSONObject().put("text", "दूध and bread"), "b", 2)); Inbox.add(ctx, Inbox.fact("share", "text", JSONObject(), "a", 1))
        repeat(2) { assertEquals(listOf("a", "b"), Inbox.take(ctx).map { it.getString("id") }) }
        assertEquals("दूध and bread", Inbox.take(ctx)[1].getJSONObject("body").getString("text"))
        for (f in File(ctx.createDeviceProtectedStorageContext().filesDir, "inbox").listFiles()!!) assertFalse(f.name, String(f.readBytes()).contains("bread"))
        Inbox.done(ctx, setOf("a")); assertEquals(1, Inbox.count(ctx))
    }

    private val eight = "dose@2026-12-25T08:00#a"; private val evening = "dose@2026-12-25T20:00#b"
    private fun marked() = Inbox.take(ctx).map { it.getJSONObject("body").getString("about") }

    @Test fun twoTabletsTakenWhileTheAppIsClosedAreBothKept() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        Bell.set(ctx, agenda(entry("first", now - 1000, eight), entry("second", now - 1000, evening))); shows("both ring", eight, evening)
        Bell.answer(ctx, "first", eight, "taken", closes = false); Thread.sleep(5); Bell.answer(ctx, "second", evening, "taken", closes = false)
        assertEquals(listOf(eight, evening), marked())
        Thread.sleep(5); Bell.answer(ctx, "second", evening, "taken", closes = false); assertEquals("pressed twice is one answer", listOf(eight, evening), marked())
        Inbox.done(ctx, setOf(Inbox.take(ctx)[0].getString("id"))); assertEquals("the other one stays until it is read", listOf(evening), marked())
        Bell.set(ctx, agenda(over = listOf(eight, evening)))
    }

    /** Until December 2026 a file was called after what stands before the first @, in hex. One may lie there when the app is updated. */
    @Test fun anAnswerOfTheVersionBeforeIsReadAndIsTakenAwayAlone() {
        val lock = Inbox.prepare(ctx); val dir = File(ctx.createDeviceProtectedStorageContext().filesDir, "inbox")
        fun before(place: String, end: String, plain: ByteArray) { val name = place.toByteArray().joinToString("") { "%02x".format(it) } + end; File(dir, name).writeWhole(Envelope.close(plain, name) { Locks.wrapForInbox(lock, it) }) }
        val old = Inbox.fact("reminder", "answered", JSONObject().put("about", eight), "reminder:$eight@1", 1); before("reminder:dose", ".fact", old.toString().toByteArray())
        Inbox.add(ctx, Inbox.fact("reminder", "answered", JSONObject().put("about", evening), "reminder:$evening@2", 2))
        assertEquals(listOf(eight, evening), marked())
        Inbox.done(ctx, setOf("reminder:$eight@1")); assertEquals(listOf(evening), marked()); Inbox.done(ctx, setOf("reminder:$evening@2")); assertEquals(0, Inbox.count(ctx))
        before("share:one", ".0", "%PDF".toByteArray()); before("share:one", ".fact", Inbox.fact("share", "file", JSONObject(), "share:one", 3).toString().toByteArray())
        assertEquals("%PDF", String(Inbox.part(ctx, "share:one", 0).first!!)); Inbox.done(ctx, setOf("share:one")); assertEquals(null, Inbox.part(ctx, "share:one", 0).first); assertEquals(0, Inbox.count(ctx))
    }

    @Test fun aNewerReadingTakesTheOlderOnesPlaceAndIsNotTakenAwayWithIt() {
        Inbox.add(ctx, Inbox.fact("sleep", "nights", JSONObject(), "sleep@1", 1)); Inbox.add(ctx, Inbox.fact("sleep", "nights", JSONObject(), "sleep@2", 2))
        assertEquals(listOf("sleep@2"), Inbox.take(ctx).map { it.getString("id") })
        Inbox.done(ctx, setOf("sleep@1")); assertEquals(1, Inbox.count(ctx))
    }

    @Test fun aSharedFileIsKeptWholeAndOneThatIsTooLargeIsNotKeptAtAll() {
        val file = Envelope.random((2 shl 20) + 77)
        assertTrue(Inbox.addFile(ctx, "application/pdf", 3L shl 20) { "bill.pdf" to file.inputStream() })
        val id = Inbox.take(ctx).single().getString("id"); var out = ByteArray(0); var n = 0
        while (true) { val (part, more) = Inbox.part(ctx, id, n++); out += part!!; if (!more) break }
        assertArrayEquals(file, out); assertEquals(3, n)
        Inbox.done(ctx, setOf(id)); assertEquals(null, Inbox.part(ctx, id, 0).first)
        assertFalse(Inbox.addFile(ctx, "application/pdf", 2L shl 20) { "large.pdf" to file.inputStream() }); assertEquals(0, Inbox.count(ctx))
    }

    // ---- what rings ----

    private fun entry(id: String, at: Long, about: String?) = JSONObject().put("id", id).put("at", at).put("until", at + 3_600_000).put("exact", true).put("about", about)
        .put("title", "Vidura").put("body", "Vitamin D, after food").put("locked", "Tablet, 08:00").put("buttons", JSONArray().put(JSONObject().put("key", "taken").put("label", "Taken").put("whileLocked", true)))
    private fun agenda(vararg e: JSONObject, over: List<String> = emptyList()) = JSONObject().put("entries", JSONArray(e.toList())).put("over", JSONArray(over))
    /** Android takes its time to show and to take away, more so on a slow machine. */
    private fun shows(what: String, vararg tags: String) {
        val end = System.currentTimeMillis() + 8000; var now: Set<String>
        do { Thread.sleep(300); now = notes.activeNotifications.filter { it.id == 1 }.mapTo(HashSet()) { it.tag } } while (now != tags.toSet() && System.currentTimeMillis() < end)
        assertEquals(what, tags.toSet(), now)
    }

    @Test fun oneAnswerTakesTheRingAwayFilesTheTapAndEndsTheSecondRing() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        val a = agenda(entry("one", now - 1000, "tablet"), entry("two", now + 12_000, "tablet"), entry("other", now - 1000, null))
        Bell.set(ctx, a); shows("both ring", "tablet", "#other")
        Bell.answer(ctx, "one", "tablet", "taken", closes = false); shows("the answered one is gone", "#other")
        val fact = Inbox.take(ctx).single(); assertEquals("answered", fact.getString("kind")); assertEquals("one", fact.getJSONObject("body").getString("entry")); assertEquals("taken", fact.getJSONObject("body").getString("button"))
        Thread.sleep(maxOf(0, now + 14_000 - System.currentTimeMillis())); Bell.set(ctx, a); shows("the second ring of the same tablet stays away", "#other")
        Bell.set(ctx, agenda(over = listOf("#other"))); shows("what was marked in the app is taken off the screen")
    }

    @Test fun laterClosesTheNoticeFilesNothingAndTheSecondRingStillComes() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        val a = agenda(entry("first", now - 1000, "pill"), entry("second", now + 15_000, "pill"))
        Bell.set(ctx, a); shows("the first ring", "pill")
        Bell.answer(ctx, "first", "pill", "later", closes = true); shows("closed")
        assertEquals("nothing is filed", 0, Inbox.take(ctx).size)
        Thread.sleep(maxOf(0, now + 15_500 - System.currentTimeMillis())); Bell.ring(ctx); shows("the second ring", "pill")
        Bell.set(ctx, agenda(over = listOf("pill")))
    }

    @Test fun aRingThatIsPutOffGoesAtOnceIsFiledWithItsMinuteAndATabletIsNot() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        fun later(stays: Boolean) = JSONArray().put(JSONObject().put("key", "hour").put("label", "In 1 hour").put("whileLocked", true).put("again", JSONObject().put("in", 60).put("stays", stays)))
        Bell.set(ctx, agenda(entry("call/x", now - 1000, "call").put("buttons", later(false)), entry("pill/0", now - 1000, "pill").put("buttons", later(true)), entry("pill/1", now + 4000, "pill").put("buttons", later(true)))); shows("both ring", "call", "pill")
        for (tag in listOf("call", "pill")) notes.activeNotifications.first { it.tag == tag }.notification.actions.single().actionIntent.send(); shows("both are put off")
        val fact = Inbox.take(ctx).single().getJSONObject("body"); assertEquals("call", fact.getString("about")); assertEquals((now / 60_000 + 60) * 60_000.0, fact.getLong("then").toDouble(), 60_000.0)
        Thread.sleep(maxOf(0, now + 5000 - System.currentTimeMillis())); Bell.ring(ctx); shows("the second ring of the tablet has another in its place")
        assertEquals(setOf("call", "pill"), Bell.rings(ctx).open(now).map { it.key }.toSet()); Inbox.done(ctx, Inbox.take(ctx).map { it.getString("id") }.toSet()); Bell.set(ctx, agenda(over = listOf("call", "pill")))
    }

    @Test fun whatAndroidHoldsForALockedPhoneIsOnlyTheWordsForIt() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        val plain = entry("plain", now - 1000, "plain").put("title", "Call Asha about the loan").put("body", "16:00").put("locked", "A reminder, 16:00").put("buttons", JSONArray().put(JSONObject().put("key", "done").put("label", "Done")))
        Bell.set(ctx, agenda(plain, entry("dose", now - 1000, "dose"))); shows("both ring", "plain", "dose")
        for (s in notes.activeNotifications.filter { it.id == 1 }) {
            val out = s.notification.publicVersion!!; val words = out.extras.keySet().mapNotNull { k -> out.extras.get(k) as? CharSequence }.map { it.toString() } + listOfNotNull(out.tickerText?.toString())
            assertEquals(s.tag, if (s.tag == "plain") "A reminder, 16:00" else "Tablet, 08:00", out.extras.getCharSequence(android.app.Notification.EXTRA_TITLE).toString())
            assertTrue("${s.tag}: $words", words.none { "Asha" in it || "Vitamin" in it }); assertEquals(s.tag, if (s.tag == "plain") 0 else 1, out.actions?.size ?: 0)
        }
        Bell.set(ctx, agenda(over = listOf("plain", "dose")))
    }

    // ---- how it sounds (docs/decisions/253). Nobody hears an emulator: what Android says that it plays is read ----

    private fun sounding() = shell("dumpsys audio").lines().any { "AudioPlaybackConfiguration" in it && "USAGE_ALARM" in it && "state:started" in it }
    private fun sounds(what: String, yes: Boolean, within: Long = 6000) { val end = System.currentTimeMillis() + within; while (sounding() != yes && System.currentTimeMillis() < end) Thread.sleep(200); if (sounding() != yes) throw AssertionError("$what: it ${if (yes) "is silent" else "still sounds"}. ${saysOfSound()}") }
    /** What Android itself says about it, or nobody knows whether it is silent or only tells it otherwise. */
    private fun saysOfSound() = (shell("dumpsys audio").lines().filter { "AudioPlaybackConfiguration" in it || "STREAM_ALARM" in it } + shell("dumpsys notification").lines().filter { Regex("mSoundNotificationKey|mZenMode=|DisableNotificationEffects|CallState|ring-t").containsMatchIn(it) }.take(8) +
        shell("logcat -d -v time -t 3000").lines().filter { Regex("NotificationPlayer|RingtonePlayer|MediaPlayer|NotificationService|MediaHTTP|StagefrightPlayer|NuPlayer").containsMatchIn(it) }.takeLast(15)).joinToString("\n  ") { it.trim().take(260) }
    private fun due(id: String, soft: Boolean = true) = entry(id, System.currentTimeMillis() - 1000, id).put("soft", soft)
    private fun rings(vararg e: JSONObject) { Bell.set(ctx, agenda(*e)); sounds("it rings", true) }
    private fun forget(vararg tags: String) { Bell.set(ctx, agenda(over = tags.toList())); sounds("and is over", false) }

    @Test fun anyAnswerStopsTheSoundAtOnce() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS")
        rings(due("button")); Bell.answer(ctx, "button", "button", "done", closes = false); sounds("a button", false, 2000); shows("and it is gone")
        rings(due("later", soft = false)); Bell.answer(ctx, "later", "later", "later", closes = true); sounds("a button that only closes it", false, 2000)
        rings(due("far")); Bell.set(ctx, agenda(over = listOf("far"))); sounds("answered on another device", false, 2000); shows("and it is gone there too")
        // An older Android opens the app from here, and a newer one only for a finger. Whatever was opened is closed again, or the next test finds it there.
        val opens = test.addMonitor(MainActivity::class.java.name, null, false)
        rings(due("tap")); notes.activeNotifications.single { it.tag == "tap" }.notification.contentIntent.send(); notes.cancel("tap", 1); sounds("opened", false, 3000)
        test.waitForMonitorWithTimeout(opens, 8000)?.let { screen -> test.runOnMainSync { screen.finish() }; test.waitForIdleSync() }; test.removeMonitor(opens); shell("input keyevent 3")
    }

    @Test fun aSwipeThatIsPassedOnLateDoesNotSilenceTheNextReminder() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val before = System.currentTimeMillis() - 60_000
        Bell.set(ctx, agenda(due("next", soft = false))); Bell.hush(ctx, "gone", before); sounds("it rings all the same", true); Thread.sleep(1500); assertTrue("and goes on", sounding())
        Thread.sleep(2000); Bell.hush(ctx, "gone", before); sounds("heard for a while, it goes quiet as before", false, 3000); shows("and stands there", "next"); forget("next")
    }
    /** Android plays the sound of one notice at a time. On 1 January 2027 a notice of Google's came half a second after a reminder, and the reminder was silent from then on. */
    private fun another(tag: String) {
        // Since Android 15 several messages in a row are made quiet by Android itself, and then the tone just goes on. Here each has to come through, or nothing is tried.
        shell("settings put system notification_cooldown_enabled 0"); for (n in 1..4) { shell("cmd notification post -t Arjun $tag$n Hello"); val end = System.currentTimeMillis() + 2500; while (System.currentTimeMillis() < end) { if (!sounding()) return; Thread.sleep(100) } }
        sounds("the sound of another app takes its place", false, 100)
    }
    @Test fun anotherAppsSoundInTheMiddleOfARingDoesNotEndIt() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); shell("input keyevent 223"); Thread.sleep(1500)
        try {
            rings(due("pill", soft = false)); Thread.sleep(1500); another("one"); sounds("it begins again, at the second look at the latest", true, 14_000); shows("and stands there once", "pill")
            another("two"); sounds("and once more", true, 14_000); Bell.answer(ctx, "pill", "pill", "taken", closes = false); sounds("answered", false, 2000); Thread.sleep(7000); assertFalse("answered is answered", sounding()); shows("and gone")
        } finally { shell("settings delete system notification_cooldown_enabled"); shell("input keyevent 224"); shell("wm dismiss-keyguard") }
    }
    @Test fun whoeverLooksAtThePhoneIsNotRungAtAnew() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); shell("input keyevent 224"); shell("wm dismiss-keyguard"); Thread.sleep(1500)
        rings(due("seen")); Thread.sleep(1500); another("three"); Thread.sleep(8000); assertFalse("it stays quiet", sounding()); shows("and stands there", "seen"); forget("seen"); shell("settings delete system notification_cooldown_enabled")
    }

    @Test fun twoAtOneMinuteAreOneSoundStandAsTwoAndOneAnswerMakesBothQuiet() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS")
        for (first in listOf("a", "b")) {
            rings(due("a"), due("b", soft = false)); shows("they stand as two", "a", "b"); Thread.sleep(1500)
            assertEquals("one sound", 1, shell("dumpsys audio").lines().count { "AudioPlaybackConfiguration" in it && "USAGE_ALARM" in it && "state:started" in it })
            Bell.answer(ctx, first, first, "done", closes = false); val other = if (first == "a") "b" else "a"; sounds("whoever pressed $first is there", false, 3000); shows("the other still waits", other)
            val left = notes.activeNotifications.single { it.tag == other }.notification; assertEquals("with its button", 1, left.actions.size); assertNotNull("and its words for a locked phone", left.publicVersion)
            Thread.sleep(1500); assertFalse("and does not begin again", sounding()); forget("a", "b"); empty()
        }
        rings(due("x"), due("y")); notes.activeNotifications.single { it.tag == "x" }.notification.deleteIntent.send(); notes.cancel("x", 1); sounds("one swiped away", false, 3000); shows("the other stays", "y"); forget("y")
    }

    @Test fun aSecondRingOfTheSameTabletIsHeardAgain() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        val a = agenda(entry("n0", now - 1000, "n"), entry("n1", now + 12_000, "n")); Bell.set(ctx, a); sounds("the first", true); Bell.hush(ctx, "nobody"); sounds("somebody is there", false, 3000); shows("it stands", "n")
        Thread.sleep(maxOf(0, now + 12_500 - System.currentTimeMillis())); Bell.ring(ctx); sounds("half an hour later", true); forget("n")
    }

    /** Swiped away as a finger does it: Android takes the notice, and tells us with what we left for that. */
    private fun swipe(tag: String) { val n = notes.activeNotifications.single { it.tag == tag }; assertTrue("$tag can be swiped away", n.isClearable); n.notification.deleteIntent.send(); notes.cancel(tag, n.id) }
    @Test fun aTabletThatWasSwipedAwayIsQuietIsNotTakenAndRingsOnceMore() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        Bell.set(ctx, agenda(entry("s0", now - 1000, "s"), entry("s1", now + 14_000, "s"))); sounds("the first", true); swipe("s"); sounds("swiped away", false, 3000); shows("it is gone"); assertEquals("and nobody has answered", 0, Inbox.count(ctx))
        Thread.sleep(maxOf(0, now + 14_500 - System.currentTimeMillis())); Bell.ring(ctx); sounds("it rings once more", true); shows("and stands there", "s"); swipe("s"); sounds("swiped away again", false, 3000); assertEquals("still no answer", 0, Inbox.count(ctx)); Bell.ring(ctx); shows("and that was the last"); forget("s")
    }
    @Test fun everyNoticeButTheRunningFocusCanBeSwipedAway() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        Bell.set(ctx, agenda(due("tablet", soft = false), due("task"), entry("last-day", now - 1000, "last-day").put("exact", false), entry("question", now - 1000, "question").put("quiet", true))); shows("all kinds of a reminder", "tablet", "task", "last-day", "question")
        for (tag in listOf("tablet", "task", "last-day", "question")) swipe(tag); shows("none is left"); assertEquals("and none is answered", 0, Inbox.count(ctx)); forget("tablet", "task", "last-day", "question")
        val app = Focusing.App("x", "X", "What pulled you here?", "Open X for 5 min", "Open X"); val f = Focusing("deck", now, now + 600_000, now + 600_000, listOf(app), "Meridian deck", "{n} minutes to go", listOf(Focusing.Why("habit", "Just habit")), "own", "back", "Focus", "Focus", "I am done")
        Focus.notice(ctx, f, app, now); var n = notes.activeNotifications.find { it.notification.channelId != "rest" && it.id != 1 }; val end = System.currentTimeMillis() + 8000; while (n == null && System.currentTimeMillis() < end) { Thread.sleep(200); n = notes.activeNotifications.find { it.id != 1 } }
        assertTrue("the question during a focus", n!!.isClearable); notes.cancelAll(); assertTrue("only the focus that runs stays", Focus.running(ctx, f).flags and android.app.Notification.FLAG_ONGOING_EVENT != 0)
    }

    @Test fun whatIsNoReminderDoesNotRing() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis()
        Bell.set(ctx, agenda(entry("last-day", now - 1000, "last-day").put("exact", false), entry("question", now - 1000, "question").put("quiet", true))); shows("both are shown", "last-day", "question"); Thread.sleep(1500); assertFalse(sounding())
        assertEquals(setOf("rest"), notes.activeNotifications.filter { it.id == 1 }.mapTo(HashSet()) { it.notification.channelId }); forget("last-day", "question")
    }

    @Test fun aTabletIsHeardAlthoughANoteCameInTheSameSecond() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); val now = System.currentTimeMillis(); val note = entry("note", now - 2000, "note").put("exact", false)
        Bell.set(ctx, agenda(note, due("pill", soft = false))); sounds("both at one minute", true); forget("note", "pill"); empty()
        Bell.set(ctx, agenda(note)); Bell.set(ctx, agenda(note, due("pill", soft = false))); sounds("one right after the other", true); forget("note", "pill")
    }

    /** As the version before left them. Android brings a channel that was deleted back as it was, so this also shows that the new ones have names of their own. */
    private fun before(exact: Int, rest: Int) {
        for (c in Channel.entries) notes.deleteNotificationChannel(c.id); notes.deleteNotificationChannel(Channel.OLD)
        for ((id, how) in listOf(Channel.OLD to exact, "rest" to rest)) { notes.createNotificationChannel(android.app.NotificationChannel(id, id, how)) }
    }
    @Test fun theOldChannelGoesAndANoticeThatStandsInItIsNotLost() {
        if (SDK_INT >= 33) may("android.permission.POST_NOTIFICATIONS"); before(4, 3)
        notes.notify("old", 1, android.app.Notification.Builder(ctx, Channel.OLD).setSmallIcon(R.drawable.ic_mark).setContentTitle("Tablet, 08:00").build()); shows("from before the update", "old")
        Bell.ring(ctx); shows("it still stands", "old"); notes.cancel("old", 1); shows("answered"); Bell.ring(ctx)
        assertEquals("the old one is gone", null, notes.getNotificationChannel(Channel.OLD)); val c = notes.getNotificationChannel(Channel.TABLETS.id)
        assertEquals(android.media.AudioAttributes.USAGE_ALARM, c.audioAttributes.usage); assertEquals("android.resource://${ctx.packageName}/raw/reminder", c.sound.toString()); assertTrue(c.shouldVibrate()); assertEquals(4, c.importance)
        ctx.contentResolver.openAssetFileDescriptor(c.sound, "r")!!.use { assertTrue("the sound is there, and Android may play it", it.length > 50_000) }
    }

    @Test fun theChannelsAreThoseThreeAndNoOlderOne() { Bell.ring(ctx); assertEquals(setOf(Channel.TABLETS.id, Channel.TASKS.id, Channel.REST.id), notes.notificationChannels.mapTo(HashSet()) { it.id }.intersect(setOf(Channel.OLD, "rest", "ring-tablets", "ring-tasks"))) }

    // ---- what the phone knows ----

    private fun read(vararg names: String): Map<String, JSONObject> {
        assumeTrue("this web view has no engine to read with", JavaScriptSandbox.isSupported())
        return JSONArray(Follow.run(ctx, runBlocking { Sources.raw(ctx, names.toList(), 7) })).objects().associate { it.getString("source") to it.getJSONObject("body") }
    }

    private fun shell(command: String) = ParcelFileDescriptor.AutoCloseInputStream(test.uiAutomation.executeShellCommand(command)).use { it.reader().readText() }
    /** Three parts of Android each keep a note of what an app may do. For a refusal: what each of them says. */
    private fun whoKnows(all: List<String>): String {
        val client = runBlocking { HealthConnectClient.getOrCreate(ctx).permissionController.getGrantedPermissions() }
        return "Health Connect's client lacks: ${all - client}\nthe package manager lacks: ${all.filter { ctx.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }}\nthe operations: ${shell("appops get ${ctx.packageName}")}"
    }

    @Test fun healthConnectIsReadAndADayWithNothingIsUnknownNotZero() {
        assumeTrue("no Health Connect here", Sources.healthThere(ctx))
        val kinds = listOf(SleepSessionRecord::class, StepsRecord::class, WeightRecord::class, MenstruationFlowRecord::class, ExerciseSessionRecord::class)
        // Through Health Connect's own call, as its screen does it: only then do the steps this app writes count in its sums.
        val manager = ctx.getSystemService("healthconnect"); val give = manager.javaClass.getMethod("grantHealthPermission", String::class.java, String::class.java)
        test.uiAutomation.adoptShellPermissionIdentity("android.permission.MANAGE_HEALTH_PERMISSIONS")
        val all = kinds.map { HealthPermission.getWritePermission(it) } + Sources.HEALTH.keys.flatMap { Sources.needs(it) }
        for (p in all) give.invoke(manager, ctx.packageName, p)
        test.uiAutomation.dropShellPermissionIdentity(); may(*all.toTypedArray())
        val client = HealthConnectClient.getOrCreate(ctx); val until = System.currentTimeMillis() + 20_000
        while (!runBlocking { client.permissionController.getGrantedPermissions() }.containsAll(all) && System.currentTimeMillis() < until) Thread.sleep(300)
        val zone = ZoneId.systemDefault(); val day = LocalDate.now().minusDays(2); fun at(h: Double) = day.atStartOfDay(zone).toInstant().plusSeconds((h * 3600).toLong())
        val offset = zone.rules.getOffset(at(0.0)); val by = Metadata.manualEntry()
        val stages = listOf(SleepSessionRecord.Stage(at(1.0), at(3.0), SleepSessionRecord.STAGE_TYPE_DEEP), SleepSessionRecord.Stage(at(3.0), at(3.5), SleepSessionRecord.STAGE_TYPE_AWAKE), SleepSessionRecord.Stage(at(3.5), at(7.0), SleepSessionRecord.STAGE_TYPE_LIGHT))
        val records = listOf(
            SleepSessionRecord(startTime = at(1.0), startZoneOffset = offset, endTime = at(7.0), endZoneOffset = offset, metadata = by, stages = stages),
            StepsRecord(startTime = at(9.0), startZoneOffset = offset, endTime = at(10.0), endZoneOffset = offset, count = 4321, metadata = by),
            WeightRecord(time = at(8.0), zoneOffset = offset, weight = Mass.kilograms(61.5), metadata = by),
            MenstruationFlowRecord(time = at(8.0), zoneOffset = offset, metadata = by, flow = MenstruationFlowRecord.FLOW_LIGHT),
            ExerciseSessionRecord(startTime = at(18.0), startZoneOffset = offset, endTime = at(18.75), endZoneOffset = offset, metadata = by, exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_RUNNING, title = "Evening run"),
        )
        // Android keeps two notes of a leave: the package manager's, and one among its "operations", which Health Connect goes by. It carries the first over to the
        // second by itself, and now and then on a fresh install it never does: granted here, "ignore" there, for good. That is Android's and not what is tried here.
        // So after a while the second note is put right, and a line in the log says that it had to be. The service takes all or none, so nothing is written twice.
        val soon = System.currentTimeMillis() + 5_000; val last = soon + 15_000; var put = false
        while (true) try { runBlocking { client.insertRecords(records) }; break } catch (e: SecurityException) {
            val now = System.currentTimeMillis(); if (now > last) throw AssertionError("${e.message}\n${whoKnows(all)}", e)
            if (now > soon && !put) { Log.w("vidura-test", "Android lost a leave. ${whoKnows(all)}"); shell("appops set --uid ${ctx.packageName} READ_WRITE_HEALTH_DATA allow"); put = true }
            Thread.sleep(300)
        }
        // The sums come a little after the writing, and a kind that may not be read yet is left out.
        val names = arrayOf("sleep", "steps", "weight", "cycle", "exercise"); var f = read(*names); val end = System.currentTimeMillis() + 20_000
        while ((f.size < names.size || f["steps"]!!.getJSONArray("days").length() == 0) && System.currentTimeMillis() < end) { Thread.sleep(1000); f = read(*names) }
        assertEquals("every kind is read", names.toSet(), f.keys)
        assertEquals(330, f["sleep"]!!.getJSONArray("nights").getJSONObject(0).getInt("asleep"))
        val days = f["steps"]!!.getJSONArray("days"); assertEquals("only the day that was counted", 1, days.length())
        assertEquals("$day", days.getJSONObject(0).getString("day")); assertEquals(4321, days.getJSONObject(0).getInt("steps"))
        assertEquals(61500, f["weight"]!!.getJSONArray("readings").getJSONObject(0).getInt("grams"))
        assertEquals("$day", f["cycle"]!!.getJSONArray("days").getString(0))
        assertEquals("Evening run", f["exercise"]!!.getJSONArray("sessions").getJSONObject(0).getString("title"))
    }

    @Test fun theCalendarIsReadAndAHolidayKeepsItsDay() {
        may(READ_CALENDAR, WRITE_CALENDAR)
        fun Uri.asOwner() = buildUpon().appendQueryParameter(CALLER_IS_SYNCADAPTER, "true").appendQueryParameter(Calendars.ACCOUNT_NAME, "test").appendQueryParameter(Calendars.ACCOUNT_TYPE, "LOCAL").build()
        val calendar = ctx.contentResolver.insert(Calendars.CONTENT_URI.asOwner(), ContentValues().apply {
            put(Calendars.ACCOUNT_NAME, "test"); put(Calendars.ACCOUNT_TYPE, "LOCAL"); put(Calendars.NAME, "t"); put(Calendars.CALENDAR_DISPLAY_NAME, "Home"); put(Calendars.VISIBLE, 1); put(Calendars.SYNC_EVENTS, 1)
            put(Calendars.CALENDAR_ACCESS_LEVEL, Calendars.CAL_ACCESS_OWNER); put(Calendars.OWNER_ACCOUNT, "test")
        })!!
        try {
            val id = calendar.lastPathSegment!!.toLong(); val holiday = LocalDate.now().plusDays(3); val hour = (System.currentTimeMillis() / 1000 + 3600) * 1000   // Android keeps whole seconds
            // On a phone that has just started, Android's own calendar is still busy with itself and refuses an entry now and then: red twice on 27 December and once on 1 January, when ten seconds were not enough, on Android 12. So it gets a minute, also where it refuses by giving nothing back. That is our preparation and not what is tried here.
            fun <T> calm(put: () -> T): T { repeat(30) { try { put()?.let { return it } } catch (_: android.database.sqlite.SQLiteException) {}; Thread.sleep(2000) }; return put() }
            fun add(title: String, from: Long, to: Long, allDay: Boolean): Uri = calm { ctx.contentResolver.insert(Events.CONTENT_URI, ContentValues().apply {
                put(Events.CALENDAR_ID, id); put(Events.TITLE, title); put(Events.DTSTART, from); put(Events.DTEND, to); put(Events.ALL_DAY, if (allDay) 1 else 0); put(Events.EVENT_TIMEZONE, if (allDay) "UTC" else ZoneId.systemDefault().id)
            }) }!!
            add("Dentist", hour, hour + 1_800_000, false); add("Holiday", holiday.toEpochDay() * 86_400_000, (holiday.toEpochDay() + 1) * 86_400_000, true)
            // Android itself works out from the guests what the owner of the calendar has answered.
            for ((title, answer) in listOf("Invited" to Attendees.ATTENDEE_STATUS_INVITED, "Accepted" to Attendees.ATTENDEE_STATUS_ACCEPTED, "Declined" to Attendees.ATTENDEE_STATUS_DECLINED)) {
                val event = add(title, hour, hour + 1_800_000, false).lastPathSegment!!.toLong()
                assertNotNull(calm { ctx.contentResolver.insert(Attendees.CONTENT_URI, ContentValues().apply { put(Attendees.EVENT_ID, event); put(Attendees.ATTENDEE_EMAIL, "test"); put(Attendees.ATTENDEE_STATUS, answer); put(Attendees.ATTENDEE_RELATIONSHIP, Attendees.RELATIONSHIP_ATTENDEE); put(Attendees.ATTENDEE_TYPE, Attendees.TYPE_REQUIRED) }) })
            }
            val events = read("calendar")["calendar"]!!.getJSONArray("events").objects().filter { it.getString("calendar") == "Home" }.associateBy { it.getString("title") }
            assertEquals(setOf("Dentist", "Holiday", "Invited", "Accepted"), events.keys); assertEquals(setOf("Invited"), events.filterValues { it.optBoolean("open") }.keys)
            assertEquals(hour, events["Dentist"]!!.getLong("from")); assertEquals("$holiday", events["Holiday"]!!.getString("day")); assertEquals("$holiday", events["Holiday"]!!.getString("last"))
        } finally { ctx.contentResolver.delete(calendar.asOwner(), null, null) }
    }

    // ---- groups ----

    /** With Android's own engine and the phone's hardware, and an invented group whose boxes our own code locked (`news.json`). `upTo`: so many of its rows are there. */
    @Test fun aClosedPhoneSaysThatOneWasAskedByName_alsoWhenItIsLocked() {
        assumeTrue(JavaScriptSandbox.isSupported()); may("android.permission.POST_NOTIFICATIONS")
        val made = JSONObject(javaClass.classLoader!!.getResourceAsStream("news.json")!!.use { String(it.readBytes()) }); val group = made.getJSONObject("group"); val rows = made.getJSONArray("rows").objects(); var asked = 0
        fun ask(upTo: Int) = Look.Asks { token, after -> asked++; assertEquals(group.getString("token"), token); mapOf("rows" to rows.take(upTo).filter { it.getLong("seq") > after }.map { mapOf("seq" to it.getLong("seq"), "dev" to it.getLong("dev"), "n" to it.getLong("n"), "box" to it.getString("box").bytes()) }) }
        fun said() = notes.activeNotifications.filter { it.tag == group.getString("id") }.map { it.notification }
        val file = File(ctx.noBackupFilesDir, "news")
        // A list that is set also starts the real look in the background. It asked our real server with the invented token, was told that nobody knows it, and took the group off the list: then the second look here found none (twice in 41 tries, 31 December). Here nobody answers it, and that changes nothing.
        val server = File(ctx.filesDir, "server"); server.writeText("https://127.0.0.1:1")
        try {
            News.set(ctx, JSONArray().put(group)); for (w in listOf("title", "token", "key", "who")) assertFalse(w, String(file.readBytes(), Charsets.ISO_8859_1).contains(group.getString(w)))
            News.now(ctx, ask(made.getInt("first"))); assertEquals("something was added: nobody is rung", 0, said().size)
            shell("locksettings set-pin 1470"); shell("input keyevent 223"); Thread.sleep(3_000); assertTrue("the phone is locked", keyguard().isDeviceLocked)
            News.now(ctx, ask(rows.size)); assertEquals("the locked phone looked at all", 2, asked); until { said().isNotEmpty() }; val one = said().single(); assertEquals(android.app.Notification.VISIBILITY_PRIVATE, one.visibility)
            assertEquals("Something new in The family", one.publicVersion.extras.getString("android.title")); assertEquals("a locked screen is told no more", null, one.publicVersion.extras.getString("android.text"))
            val at = one.`when`; News.now(ctx, ask(rows.size)); Thread.sleep(500); assertEquals("asked once, rung once", at, said().single().`when`); assertEquals(3, asked)
            News.front = true; News.now(ctx, ask(rows.size)); assertEquals("the app is open and shows it itself", 3, asked); News.front = false
            News.now(ctx) { _, _ -> throw Look.Shut() }; until { said().isEmpty() }; News.now(ctx, ask(rows.size)); assertEquals("whoever is out is not looked for", 3, asked)
            News.set(ctx, JSONArray().put(group)); News.set(ctx, JSONArray()); assertFalse("nothing is left of it", file.exists() || Locks.there(Locks.Name.NEWS))
        } finally { News.front = false; News.set(ctx, JSONArray()); server.delete(); shell("locksettings clear --old 1470"); openAgain() }
        assertFalse("the phone is open again, or the tests after this one find the lock in front", keyguard().isKeyguardLocked)
    }
    private fun keyguard() = ctx.getSystemService(android.app.KeyguardManager::class.java)
    /** The PIN is gone at once, and the lock screen a little later: on a slow emulator it stood there until the end, and three tests of another class never saw the app. */
    private fun openAgain() { for (i in 1..30) { shell("input keyevent 224"); shell("wm dismiss-keyguard"); Thread.sleep(500); if (!keyguard().isKeyguardLocked) return } }
    private fun until(ok: () -> Boolean) { for (i in 1..100) { if (ok()) return; Thread.sleep(100) }; throw AssertionError("not within ten seconds") }

    @Test fun whatIsNotAllowedIsLeftOut() {
        assertEquals(emptySet<String>(), read("screen").keys)
        assertTrue("alarms may be exact without asking", Bell.mayBeExact(ctx))
    }
}
