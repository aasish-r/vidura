package day.vidura.app

import android.app.Instrumentation
import android.content.Context
import android.content.Intent
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertTrue

/** Opens the app for one test, waits until it is in front, and closes it again. */
abstract class Screens {
    protected val test: Instrumentation = InstrumentationRegistry.getInstrumentation()
    protected val ctx: Context = test.targetContext
    protected fun until(what: String, seconds: Int = 15, ok: () -> Boolean) { val end = System.currentTimeMillis() + seconds * 1000; while (!ok()) { assertTrue(what, System.currentTimeMillis() < end); Thread.sleep(100) } }
    protected fun <T> screen(act: (MainActivity) -> T): T {
        val s = test.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        try { until("the app is in front") { s.hasWindowFocus() }; return act(s) } finally { test.runOnMainSync { s.finish() } }
    }
    protected fun <T> onScreen(make: () -> T): T { var out: Result<T>? = null; test.runOnMainSync { out = runCatching(make) }; return out!!.getOrThrow() }
}
