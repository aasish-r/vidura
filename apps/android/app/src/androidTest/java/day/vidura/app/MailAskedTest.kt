package day.vidura.app

import androidx.javascriptengine.JavaScriptSandbox
import androidx.test.ext.junit.runners.AndroidJUnit4
import kotlinx.coroutines.runBlocking
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.ClassRule
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Mail is switched on, and this phone has no leave, or has lost one. The app, its page, its bridge, the rules and the engine they run in are the real ones. Google and the mailbox are invented, because an emulator has no Google account.
 */
@RunWith(AndroidJUnit4::class)
class MailAskedTest : Screens() {
    companion object { @ClassRule @JvmField val only = EmulatorOnly() }
    private fun mailbox(path: String): JSONObject = JSONObject().put("status", 200).put("body", when {
        path.startsWith("profile") -> JSONObject().put("emailAddress", "meera@example.com")
        path.startsWith("messages?") -> JSONObject().put("messages", JSONArray((1..12).map { JSONObject().put("id", "m%04d".format(it)) }))
        else -> JSONObject().put("id", path.substringAfter('/').substringBefore('?')).put("payload", JSONObject().put("headers", JSONArray()))
    })
    private fun clean() { Mail.invented = null; Mail.played = null; Follow.set(ctx, emptySet()); Follow.done(ctx); Kept.of(ctx).edit().apply { Kept.of(ctx).all.keys.filter { it.startsWith("mail.") }.forEach(::remove) }.commit(); Inbox.done(ctx, Inbox.take(ctx).mapTo(HashSet()) { it.getString("id") }) }
    @Before fun begin() { assumeTrue("this web view is too old to read with", JavaScriptSandbox.isSupported()); clean(); Mail.played = ::mailbox }
    @After fun end() = clean()
    private fun google(leave: String, page: Mail.Invented.() -> String = { "closed" }) = Mail.Invented(leave, page).also { Mail.invented = it }
    private fun reads() = runBlocking { Mail.read(ctx, true) }?.getString("end")

    @Test fun aLeaveThatWasNeverGivenHasNotEndedAndOneThatWasHas() {
        val g = google("ask"); assertEquals("none", reads()); assertEquals("ask", Mail.leave(ctx)); assertFalse("nothing is planned for it", Mail.unfinished(ctx))
        g.leave = "offline"; assertNull("nobody knows", reads()); assertEquals("ask", Mail.leave(ctx)); g.leave = "cannot"; assertNull(reads()); assertEquals("cannot", Mail.leave(ctx)); g.leave = "ask"; assertEquals("still none", "none", reads())
        g.leave = "yes"; assertEquals("all", reads()); g.leave = "offline"; assertNull("a line that is gone ends nothing", reads()); assertEquals("yes", Mail.leave(ctx)); g.leave = "ask"; assertEquals("ended", reads()); assertEquals("ask", Mail.leave(ctx))
        runBlocking { Mail.stop(ctx) }; assertEquals("given back, and not ended", "none", reads())
        // From before there was a line for it: what was looked at says that there was a leave.
        Kept.of(ctx).edit().putStringSet("mail.have", setOf("m0001")).commit(); assertEquals("ended", reads())
    }

    /** "Open the mail": that one mail, and a word for everything that can stand in the way. */
    @Test fun oneMailIsLookedAtAndNotKept() {
        fun look(id: String) = runBlocking { Mail.look(ctx, id) }
        val id = "19a0c0de00001234"; val g = google("yes"); val before = Inbox.take(ctx).size
        look(id).let { assertEquals(200, it.getInt("status")); assertEquals(id, JSONObject(it.getString("body")).getString("id")) }; assertEquals(before, Inbox.take(ctx).size); assertFalse("kept nowhere", Kept.of(ctx).all.toString().contains(id))
        for (bad in listOf("", "../profile", "$id?x", "M0001", "$id/modify")) assertEquals(bad, 400, look(bad).getInt("status"))
        g.leave = "ask"; assertEquals("ask", look(id).getString("leave")); g.leave = "cannot"; assertEquals("cannot", look(id).getString("leave")); g.leave = "offline"; assertEquals(0, look(id).getInt("status"))
        g.leave = "yes"; Mail.played = { JSONObject().put("status", 404) }; assertEquals(404, look(id).getInt("status"))
    }

    /** From an empty app to the end of the first reading, by the buttons of the page. */
    @Test fun theWayFromMoneyToTheFirstReading() = screen { s ->
        fun page(script: String): String { var got: String? = null; test.runOnMainSync { s.bridge.webView.evaluateJavascript(script) { got = it } }; until("the page answers") { got != null }; return got!! }
        fun card() = page("document.querySelector('.mail-card')?.innerText ?? ''")
        fun says(what: String) {
            val end = System.currentTimeMillis() + 60_000
            while (what !in card()) { if (System.currentTimeMillis() > end) { val all = page("location.href + ' ' + document.body.innerText.slice(0, 400)"); throw AssertionError("$what. The card: ${card()}. The page: $all") }; Thread.sleep(100) }
        }
        fun press(name: String) = until("the button $name", 30) { page("(() => { const b = [...document.querySelectorAll('.mail-card button')].find((x) => x.innerText.trim() === ${JSONObject.quote(name)} && !x.disabled); b?.click(); return !!b; })()") == "true" }
        fun afresh() { page("globalThis.before = 1; localStorage.setItem('ways-before', 'yes'); location.hash = '#/track/money'; setTimeout(() => location.reload(), 50); 1"); until("the page is a new one", 60) { page("document.readyState === 'complete' && !globalThis.before && !!document.querySelector('.mail-card')") == "true" } }
        var answer = "closed"; val g = google("ask") { if (answer == "yes") leave = "yes"; answer }
        until("the page is there", 60) { page("document.readyState === 'complete' && location.protocol === 'https:'") == "true" }; afresh()
        press("Read my bank’s mail"); says("has not checked this app"); press("Go on to Google"); says("closed without a yes"); assertFalse(card(), "password" in card())
        // Opened anew: mail is on, and this phone has no leave, as on a new phone of somebody who connected it elsewhere.
        afresh(); says("Not connected on this phone yet"); says("Google asks you once for that"); assertFalse(card(), Regex("no longer|password|Stopped").containsMatchIn(card()))
        answer = "failed"; press("Connect"); press("Go on to Google"); says("Google did not answer just now")
        answer = "yes"; press("Connect"); press("Go on to Google"); says("Last read today"); assertTrue(Kept.of(ctx).getStringSet("mail.have", emptySet())!!.size == 12); assertFalse(card(), "Connect" in card())
        // And a real end, after which Connect leads to Google once more.
        g.leave = "ask"; press("Read new mail"); says("Google no longer lets me read it here"); answer = "yes"; press("Connect"); press("Go on to Google"); says("Last read today"); assertFalse(card(), "no longer" in card())
        // Google forgets the app: nothing has ended.
        g.leave = "cannot"; press("Read new mail"); says("This app cannot read bank mail"); assertFalse(card(), "password" in card())
    }
}
