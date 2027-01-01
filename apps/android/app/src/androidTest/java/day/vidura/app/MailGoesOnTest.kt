package day.vidura.app

import android.content.Context
import android.os.ParcelFileDescriptor
import androidx.javascriptengine.JavaScriptSandbox
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.work.WorkInfo
import androidx.work.WorkManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.ClassRule
import org.junit.Test
import org.junit.runner.RunWith
import java.util.concurrent.ConcurrentHashMap

/**
 * A long mailbox, read with no screen: broken off in the middle, as Android does it after its ten minutes and when the line goes, and read on by itself once there is a line. The rules, the engine they run in and Android's own
 * planner of work are the real ones. The mailbox is invented, because an emulator has no Google account. This process stays alive meanwhile; that Android starts a new one for such work is Android's promise.
 */
@RunWith(AndroidJUnit4::class)
class MailGoesOnTest {
    companion object { @ClassRule @JvmField val only = EmulatorOnly() }
    private val ALL = 130
    private val test = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = test.targetContext
    private fun shell(command: String) = ParcelFileDescriptor.AutoCloseInputStream(test.uiAutomation.executeShellCommand(command)).use { String(it.readBytes()) }
    @Volatile private var there = true
    private fun line(on: Boolean) { there = on; for (x in listOf("wifi", "data")) shell("svc $x ${if (on) "enable" else "disable"}") }
    private fun until(what: String, seconds: Int, ask: () -> Boolean) { val end = System.currentTimeMillis() + seconds * 1000L; while (!ask()) { assertTrue("$what: not within $seconds s", System.currentTimeMillis() < end); Thread.sleep(500) } }
    private val asked = ConcurrentHashMap<String, Int>()
    private fun mailbox(path: String): JSONObject {
        if (!there) return JSONObject().put("status", 0)
        val body = when {
            path.startsWith("profile") -> JSONObject().put("emailAddress", "meera@example.com")
            path.startsWith("messages?") -> JSONObject().put("messages", JSONArray((1..ALL).map { JSONObject().put("id", "m%04d".format(it)) }))
            else -> path.substringAfter('/').substringBefore('?').let { id -> asked.merge(id, 1, Int::plus); JSONObject().put("id", id).put("payload", JSONObject().put("headers", JSONArray())) }
        }
        return JSONObject().put("status", 200).put("body", body)
    }
    private fun seen() = Inbox.take(ctx).filter { it.getString("source") == "mail" }.flatMap { it.getJSONObject("body").getJSONArray("seen").strings() }
    private fun waits() = WorkManager.getInstance(ctx).getWorkInfosForUniqueWork("follow-mail").get().map { it.state }

    @Before fun begin() {
        assumeTrue("this web view is too old to read with", JavaScriptSandbox.isSupported())
        // Switched on without the round every six hours, which would read beside this and hide whether the phone goes on by itself.
        end(); Kept.of(ctx).edit().putStringSet("follow", setOf("mail")).commit(); Mail.played = ::mailbox
    }
    @After fun end() { line(true); Mail.played = null; Follow.set(ctx, emptySet()); Follow.done(ctx); Kept.of(ctx).edit().apply { Kept.of(ctx).all.keys.filter { it.startsWith("mail.") }.forEach(::remove) }.commit(); Inbox.done(ctx, Inbox.take(ctx).mapTo(HashSet()) { it.getString("id") }) }

    @Test fun aLongMailboxIsReadOnAfterItWasBrokenOffAndEveryMailOnce() {
        // The line goes in the middle, and Android ends the work that needs it.
        runBlocking { val work = launch(Dispatchers.IO) { Follow.now(ctx) }; until("the first piece", 240) { seen().size >= 50 }; Thread.sleep(3000); work.cancelAndJoin() }
        line(false); val before = seen(); assertTrue("${before.size} of $ALL were read before the line went", before.size in 50 until ALL); assertEquals("each once", before.size, before.toSet().size); assertTrue(Mail.unfinished(ctx))
        Follow.goOn(ctx); Thread.sleep(75_000); assertEquals("it waits for a line", listOf(WorkInfo.State.ENQUEUED), waits()); assertEquals(before.size, seen().size)
        // Nobody opens the app.
        line(true); until("the rest", 480) { !Mail.unfinished(ctx) && seen().size >= ALL }
        val all = seen(); assertEquals("every mail", ALL, all.toSet().size); assertEquals("and none twice", ALL, all.size); assertTrue("only what was under way when it broke off is asked again: ${asked.values.sum()}", asked.values.sum() <= ALL + 10); until("nothing is planned any more", 30) { waits().all { it.isFinished } }
    }
    @Test fun aMailboxThatIsReadToItsEndPlansNothing() { Kept.of(ctx).edit().putStringSet("mail.have", (1..ALL).mapTo(HashSet()) { "m%04d".format(it) }).commit(); runBlocking { Follow.now(ctx) }; assertFalse(Mail.unfinished(ctx)); Follow.goOn(ctx); assertTrue("${waits()}", waits().none { !it.isFinished }) }
    /** Google refuses one search (a phone, 1 January 2027). The rest is read to its end, what was left out is remembered over the end of the reading, and comes with the next one. */
    @Test fun aSearchThatIsRefusedLeavesOutOneBankAndTheNextReadingAsksForIt() {
        var bad = true; val searched = ConcurrentHashMap.newKeySet<String>()
        Mail.played = { p -> if (p.startsWith("messages?")) { searched.add(p); if (bad && Regex("[( ]hdfcbank\\.net[) ]").containsMatchIn(java.net.URLDecoder.decode(p, "UTF-8"))) JSONObject().put("status", 400) else JSONObject().put("status", 200).put("body", JSONObject()) } else mailbox(p) }
        val one = runBlocking { Mail.read(ctx, true) }!!; assertEquals("all", one.getString("end")); assertEquals(setOf("hdfcbank.net"), one.getJSONObject("left").keys().asSequence().toSet()); assertFalse("it is not tried again and again", Mail.unfinished(ctx))
        val soon = runBlocking { Mail.read(ctx, false) }!!; assertTrue("nothing was asked, and it says so", soon.getBoolean("skipped"))
        val first = one.getJSONObject("left").getLong("hdfcbank.net"); bad = false; searched.clear(); val two = runBlocking { Mail.read(ctx, true) }!!; assertFalse(two.has("left"))
        assertTrue("from its own first day", searched.any { java.net.URLDecoder.decode(it, "UTF-8").contains("from:(hdfcbank.net) after:$first ") }); assertFalse(Kept.of(ctx).contains("mail.owed"))
    }
    /** Stopped and connected again, and the app was closed before the phone heard of the stop. What it remembers would leave out mails whose payments stand nowhere. */
    @Test fun aStopThePhoneNeverHeardOfLeavesNoMailOut() {
        fun remembers() = Kept.of(ctx).edit().putStringSet("mail.have", (1..ALL).mapTo(HashSet()) { "m%04d".format(it) }).putLong("mail.after", System.currentTimeMillis() / 1000).commit()
        fun few(p: String) = if (p.startsWith("messages?")) JSONObject().put("status", 200).put("body", JSONObject().put("messages", JSONArray((1..3).map { JSONObject().put("id", "m%04d".format(it)) }))) else mailbox(p)
        Mail.played = ::few
        Kept.of(ctx).edit().remove("mail.eyes").commit(); remembers(); assertEquals("a reader that has learned looks at all of them once more", 3, runBlocking { Mail.read(ctx, true) }!!.getJSONArray("seen").length())
        remembers(); assertEquals("usually none is read twice", 0, runBlocking { Mail.read(ctx, true) }!!.getJSONArray("seen").length())
        remembers(); assertEquals("all of them come again", 3, runBlocking { Mail.read(ctx, true, true) }!!.getJSONArray("seen").length())
        remembers(); Inbox.add(ctx, Inbox.fact("mail", "read", JSONObject().put("seen", JSONArray(listOf("m0001"))), "mail:1.0")); assertEquals("not while the records have not taken what lies there", 0, runBlocking { Mail.read(ctx, true, true) }!!.getJSONArray("seen").length())
    }
}
