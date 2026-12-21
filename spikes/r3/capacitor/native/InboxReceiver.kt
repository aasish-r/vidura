package day.vidura.spike.cap

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Process
import android.os.SystemClock
import android.util.Log
import androidx.javascriptengine.JavaScriptSandbox
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/** Stands in for a notification button, tile or worker: runs the shared core and writes to the locked database
 *  with no screen and no WebView. Exported only so the test can call it over adb. */
class InboxReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pending = goAsync()
        thread {
            try {
                val t0 = SystemClock.elapsedRealtime()
                val core = context.assets.open("public/core.js").bufferedReader().use { it.readText() }
                val supported = JavaScriptSandbox.isSupported()
                var read = "{}"
                if (supported) JavaScriptSandbox.createConnectedInstanceAsync(context.applicationContext).get(20, TimeUnit.SECONDS).use { box ->
                    box.createIsolate().use { read = it.evaluateJavaScriptAsync("$core\nreadLine('Rs. 1,499 at Hotstar')").get(5, TimeUnit.SECONDS) }
                }
                val t1 = SystemClock.elapsedRealtime()
                Vault.open(context).execSQL("INSERT INTO inbox(at, source, body) VALUES (?,?,?)", arrayOf<Any>(System.currentTimeMillis(), "receiver", read))
                val t2 = SystemClock.elapsedRealtime()
                Log.i("Spike", "RECEIVER {\"coreSupported\":$supported,\"runCoreMs\":${t1 - t0},\"openAndWriteMs\":${t2 - t1},\"sinceProcessStartMs\":${t2 - Process.getStartElapsedRealtime()}}")
            } catch (e: Throwable) {
                Log.e("Spike", "RECEIVER {\"failed\":\"$e\"}")
            } finally { pending.finish() }
        }
    }
}
