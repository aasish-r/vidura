package day.vidura.app

import android.content.Context
import androidx.javascriptengine.IsolateStartupParameters
import androidx.javascriptengine.JavaScriptSandbox
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/** Reads what the person allowed while the app is closed, a few times a day, and leaves the facts in the inbox. */
object Follow {
    private const val WORK = "follow"
    private const val DAYS = 7
    fun names(ctx: Context): Set<String> = Kept.of(ctx).getStringSet(WORK, null).orEmpty()

    fun set(ctx: Context, names: Set<String>) {
        Kept.of(ctx).edit().putStringSet(WORK, names).commit()
        val work = WorkManager.getInstance(ctx)
        if (names.isEmpty()) { work.cancelUniqueWork(WORK); return }
        val often = PeriodicWorkRequestBuilder<FollowWorker>(6, TimeUnit.HOURS).setConstraints(Constraints.Builder().setRequiresBatteryNotLow(true).build()).build()
        work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, often)
    }

    /** How many facts were left. 0 also where the phone has no engine to read with; then they are read when the app opens. */
    suspend fun now(ctx: Context): Int = withContext(Dispatchers.IO) {
        if (!JavaScriptSandbox.isSupported()) return@withContext 0
        val facts = JSONArray(run(ctx, Sources.raw(ctx, names(ctx), DAYS))).objects()
        for (f in facts) Inbox.add(ctx, f)
        facts.size
    }

    /** The core's own readers, with no page and no screen: apart from the app, with no network and no files, and gone afterwards. */
    fun run(ctx: Context, raw: String): String {
        val script = ctx.assets.open("background.js").use { String(it.readBytes()) }
        JavaScriptSandbox.createConnectedInstanceAsync(ctx).get(30, TimeUnit.SECONDS).use { box ->
            val limits = IsolateStartupParameters().apply { if (box.isFeatureSupported(JavaScriptSandbox.JS_FEATURE_ISOLATE_MAX_HEAP_SIZE)) maxHeapSizeBytes = 64L shl 20 }
            box.createIsolate(limits).use { js ->
                js.evaluateJavaScriptAsync(script).get(30, TimeUnit.SECONDS)
                return js.evaluateJavaScriptAsync("read(${JSONObject.quote(raw)})").get(30, TimeUnit.SECONDS)
            }
        }
    }
}

class FollowWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    /** Never tried again at once: the next time comes in a few hours, and nothing is lost, because the phone still knows. */
    override suspend fun doWork(): Result { runCatching { Follow.now(applicationContext) }; return Result.success() }
}
