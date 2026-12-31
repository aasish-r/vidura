package day.vidura.app

import android.content.ActivityNotFoundException
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import java.util.concurrent.Executors

/**
 * "Continue with Google" on a phone (docs/decisions/237). Google's page asks, in the browser, because Google refuses it inside a web view; the answer comes back over a link that Android gives to this app alone.
 * The leave stays in this object, in memory, and the page never sees it. It opens one hidden folder and nothing else of the account.
 */
@CapacitorPlugin(name = "Google")
class GooglePlugin : Plugin() {
    private val apart = Executors.newSingleThreadExecutor()
    private val drawer = Drawer()
    private val way = Way(BuildConfig.WAY, BuildConfig.HOST, SystemClock::elapsedRealtime)
    private val soon = Handler(Looper.getMainLooper())
    /** The question that is open. There is one at a time. `away`: the browser has come in front since. */
    private var asked: PluginCall? = null
    private var away = false
    @Volatile private var leave: String? = null

    override fun load() { BackActivity.heard = ::heard }
    override fun handleOnDestroy() { BackActivity.heard = null; soon.removeCallbacksAndMessages(null); way.end(); leave = null; apart.shutdownNow() }
    override fun handleOnStop() { away = asked != null }
    /** Back without an answer: the page was closed. The answer comes before this, and the moment is for a phone where it does not. */
    override fun handleOnResume() { if (away) soon.postDelayed({ if (away) settle("no") }, 1500) }

    /**
     * Google asks for the account every time (`select_account`), because whoever chose the wrong one would stand before an empty folder for ever (the owner, 27 December 2026).
     * `quiet`: right after something was cleared away, in the same tap. The leave from a moment ago still counts then, and nobody is asked twice.
     * yes, no (closed or refused), link (Android would not bring the answer here, so nobody is sent away), failed, or cannot (no browser).
     */
    @PluginMethod
    fun ask(call: PluginCall) = activity.runOnUiThread {
        if (call.getBoolean("quiet") == true && leave != null) call.say("yes")
        else if (!Way.comesBack(context)) call.say("link")
        else {
            settle("no"); asked = call; leave = null
            try { Way.open(activity, way.ask()) } catch (_: ActivityNotFoundException) { settle("cannot") }
        }
    }
    /** On the screen's own thread, from the door. */
    private fun heard(link: String): Boolean { val said = way.answer(link) ?: return !way.waits; if (asked != null) { leave = said.leave; settle(said.why) }; return true }
    private fun settle(what: String) { way.end(); away = false; val call = asked; asked = null; call?.say(what) }

    @PluginMethod
    fun list(call: PluginCall) = call.within { json("ids" to JSONArray(drawer.list(it))) }
    @PluginMethod
    fun read(call: PluginCall) = call.within { json("text" to drawer.read(it, call.getString("id")!!)) }
    @PluginMethod
    fun write(call: PluginCall) = call.within { json("id" to drawer.write(it, call.getString("text")!!)) }
    @PluginMethod
    fun remove(call: PluginCall) = call.within { drawer.remove(it, call.getString("id")!!); json() }

    private fun PluginCall.say(what: String) = resolve(json("is" to what))
    private fun PluginCall.within(work: (String) -> com.getcapacitor.JSObject) {
        val t = leave ?: return reject("leave", "leave")
        apart.execute { try { resolve(work(t)) } catch (e: Exception) { val why = Drawer.why(e); if (why == "leave") leave = null; reject(why, why) } }
    }
}
