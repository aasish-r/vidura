package day.vidura.app

import android.content.Context
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/** One of our own scripts in Android's small engine, for work while the app's page is closed. Started when it is first asked, and gone afterwards. It has no network and no files. */
class Small(private val ctx: Context, private val script: String) : AutoCloseable {
    private var box: JavaScriptSandbox? = null; private var js: JavaScriptIsolate? = null

    /** false: this phone has no such engine. */
    fun start(): Boolean {
        if (js != null) return true
        if (!JavaScriptSandbox.isSupported()) return false
        box = JavaScriptSandbox.createConnectedInstanceAsync(ctx).get(30, TimeUnit.SECONDS); js = box!!.createIsolate()
        js!!.evaluateJavaScriptAsync(ctx.assets.open(script).use { String(it.readBytes()) }).get(30, TimeUnit.SECONDS)
        return true
    }
    /** What the function answers, as the one entry of a list. Null where there is no engine. */
    fun run(name: String, said: JSONObject, wait: Long = 30_000): JSONArray? = if (!start()) null else JSONArray("[" + js!!.evaluateJavaScriptAsync("$name(${JSONObject.quote(said.toString())})").get(wait, TimeUnit.MILLISECONDS) + "]")
    override fun close() { js?.close(); js = null; box?.close(); box = null }
}
