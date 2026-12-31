package day.vidura.app

import android.content.Context
import androidx.javascriptengine.IsolateStartupParameters
import androidx.javascriptengine.JavaScriptSandbox
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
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
    private const val MORE = "follow-mail"
    private const val DAYS = 7
    fun names(ctx: Context): Set<String> = Kept.of(ctx).getStringSet(WORK, null).orEmpty()

    fun set(ctx: Context, names: Set<String>) {
        Kept.of(ctx).edit().putStringSet(WORK, names).commit()
        val work = WorkManager.getInstance(ctx)
        if (names.isEmpty()) { work.cancelUniqueWork(WORK); return }
        val often = PeriodicWorkRequestBuilder<FollowWorker>(6, TimeUnit.HOURS).setConstraints(Constraints.Builder().setRequiresBatteryNotLow(true).build()).build()
        work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, often)
    }

    /** The mailbox was not read to its end: Android ended the work after its ten minutes, the app was closed, or the line was gone. The phone goes on by itself as soon as there is a line, and waits longer each time that nothing comes of it. */
    fun goOn(ctx: Context) {
        if ("mail" !in names(ctx) || !Mail.unfinished(ctx)) return
        val on = OneTimeWorkRequestBuilder<MailWorker>().setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).setInitialDelay(1, TimeUnit.MINUTES).setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 1, TimeUnit.MINUTES).build()
        WorkManager.getInstance(ctx).enqueueUniqueWork(MORE, ExistingWorkPolicy.KEEP, on)
    }
    fun done(ctx: Context) { WorkManager.getInstance(ctx).cancelUniqueWork(MORE) }

    /** How many facts were left. 0 also where the phone has no engine to read with; then they are read when the app opens. */
    suspend fun now(ctx: Context, names: Set<String> = names(ctx)): Int = withContext(Dispatchers.IO) {
        if (!JavaScriptSandbox.isSupported()) return@withContext 0
        val facts = JSONArray(run(ctx, Sources.raw(ctx, names, DAYS))).objects()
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
    override suspend fun doWork(): Result { try { runCatching { Follow.now(applicationContext) } } finally { Follow.goOn(applicationContext) }; return Result.success() }
}

/** The rest of a mailbox. What was read is kept piece by piece, so nothing is read twice, however often it is broken off. */
class MailWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    override suspend fun doWork(): Result {
        if ("mail" !in Follow.names(applicationContext)) return Result.success()
        runCatching { Follow.now(applicationContext, setOf("mail")) }
        return if (Mail.unfinished(applicationContext)) Result.retry() else Result.success()
    }
}
