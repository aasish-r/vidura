package day.vidura.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit

/**
 * Looks at the person's groups now and then while the app is closed, and says so when they were asked by name (docs/decisions/218). Whether they were is found by our own
 * code in Android's small engine. What lies here for it: for each group a token that only reads, today's key and a ready line. It opens on a locked phone too, or nothing could be said there.
 */
object News {
    private const val WORK = "news"
    private const val CHANNEL = "groups"
    private const val ID = 2
    private const val EVERY = 30L
    /** The page is on the screen, and shows it itself. */
    @Volatile var front = false

    private fun file(ctx: Context) = File(ctx.noBackupFilesDir, WORK)
    private fun notes(ctx: Context) = ctx.getSystemService(NotificationManager::class.java)
    /** Nothing there is an empty list. Something that does not open is no empty list: just after a new PIN the phone's keys refuse for a moment, and a look that took that for "no groups" said nothing to somebody who was asked by name. So it is tried again, and then it is said. */
    private fun read(ctx: Context): JSONArray = Look.again { if (!file(ctx).exists()) JSONArray() else JSONArray(String(Envelope.open(file(ctx).readBytes(), WORK) { Locks.unlock(Locks.Name.NEWS, it) })) }
    private fun write(ctx: Context, all: JSONArray) = file(ctx).writeWhole(Envelope.close(all.toString().toByteArray(), WORK) { Locks.lock(Locks.Name.NEWS, it) })

    /** The whole list, as the app has it now. What is no longer in it is gone from here in the same step. */
    @Synchronized
    fun set(ctx: Context, all: JSONArray) {
        if (all.length() == 0 && !file(ctx).exists()) return   // most people are in no group, and nothing is begun for them
        val now = all.objects(); for (g in runCatching { read(ctx) }.getOrDefault(JSONArray()).objects()) if (now.none { it.getString("id") == g.getString("id") && it.getJSONArray("asked").length() > 0 }) notes(ctx).cancel(g.getString("id"), ID)
        val work = WorkManager.getInstance(ctx)
        if (now.isEmpty()) { work.cancelUniqueWork(WORK); file(ctx).delete(); Locks.remove(Locks.Name.NEWS); return }
        write(ctx, all)
        val often = PeriodicWorkRequestBuilder<NewsWorker>(EVERY, TimeUnit.MINUTES).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).setRequiresBatteryNotLow(true).build()).build()
        work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, often)
    }

    /** One look at every group. Each is kept as soon as it is known, so a phone that stops half-way asks nothing twice and rings nothing twice. */
    fun now(ctx: Context, ask: Look.Asks = Look.Ask(Look.OURS)) {
        if (front) return
        Engine(ctx).use { engine ->
            for (g in read(ctx).objects()) {
                val seen = Look.at(g, ask, engine::open, engine::asked)
                val rings = synchronized(this) {
                    // The app may have written a newer list meanwhile, and that one knows more.
                    val all = read(ctx).objects(); val at = all.indexOfFirst { it.getString("id") == g.getString("id") && it.getLong("after") == g.getLong("after") && it.getString("token") == g.getString("token") }
                    if (at < 0) return@synchronized false
                    write(ctx, JSONArray(if (seen == null) all.filterIndexed { n, _ -> n != at } else all.mapIndexed { n, o -> if (n == at) seen.group else o })); seen?.rings == true
                }
                if (seen == null || seen.group.getJSONArray("asked").length() == 0) notes(ctx).cancel(g.getString("id"), ID)
                if (rings) ring(ctx, g)
            }
        }
    }

    private fun ring(ctx: Context, g: JSONObject) {
        if (!notes(ctx).areNotificationsEnabled()) return
        notes(ctx).createNotificationChannel(NotificationChannel(CHANNEL, ctx.getString(R.string.channel_groups), NotificationManager.IMPORTANCE_DEFAULT))
        fun base() = Notification.Builder(ctx, CHANNEL).setSmallIcon(R.drawable.ic_mark).setColor(ctx.getColor(R.color.now)).setContentTitle(g.getString("title")).setCategory(Notification.CATEGORY_SOCIAL).setAutoCancel(true)
            .setContentIntent(Opening.news(ctx, g.getString("id"), g.getString("go")))
        notes(ctx).notify(g.getString("id"), ID, base().setContentText(g.getString("text")).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(base().build()).build())
    }

    /** Android's small engine, started only when a group has something new, and gone afterwards. Without it nothing is said, and the app shows it when it opens. */
    private class Engine(private val ctx: Context) : AutoCloseable {
        private var box: JavaScriptSandbox? = null; private var js: JavaScriptIsolate? = null
        private fun run(name: String, said: JSONObject): JSONArray? {
            if (js == null) {
                if (!JavaScriptSandbox.isSupported()) return null
                box = JavaScriptSandbox.createConnectedInstanceAsync(ctx).get(30, TimeUnit.SECONDS); js = box!!.createIsolate()
                js!!.evaluateJavaScriptAsync(ctx.assets.open("news.js").use { String(it.readBytes()) }).get(30, TimeUnit.SECONDS)
            }
            return JSONArray("[" + js!!.evaluateJavaScriptAsync("$name(${JSONObject.quote(said.toString())})").get(30, TimeUnit.SECONDS) + "]")
        }
        fun open(of: JSONObject, rows: JSONArray): List<String>? = run("openBoxes", JSONObject().put("of", of).put("rows", rows))?.getJSONArray(0)?.strings()
        fun asked(who: String, boxes: List<String>, was: List<String>): List<String>? = run("askedIn", JSONObject().put("who", who).put("boxes", JSONArray(boxes)).put("was", JSONArray(was)))?.getJSONObject(0)?.getJSONArray("asked")?.strings()
        override fun close() { js?.close(); box?.close() }
    }
}

class NewsWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    /** A look that could not even read what to look for is tried again in half a minute, three times at most. Any other comes again by itself, and nothing is lost, because the group keeps it. */
    override suspend fun doWork(): Result = if (withContext(Dispatchers.IO) { runCatching { News.now(applicationContext) } }.isSuccess || runAttemptCount >= 3) Result.success() else Result.retry()
}

@CapacitorPlugin(name = "News")
class NewsPlugin : Plugin() {
    @PluginMethod
    fun set(call: PluginCall) = call.answer { News.set(context, JSONArray(call.getString("all")!!)); null }
    override fun handleOnResume() { News.front = true }
    override fun handleOnPause() { News.front = false }
}
