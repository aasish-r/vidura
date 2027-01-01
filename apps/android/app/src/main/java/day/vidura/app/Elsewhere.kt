package day.vidura.app

import android.content.Context
import android.os.PowerManager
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
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/**
 * What was set, moved, marked or stopped on another device, while the app is closed (docs/decisions/248). The other device leaves the whole list of what is to ring at our server, locked to this phone,
 * and Google wakes the phone to look. It looks by itself as well, about every half hour when Android lets it, so a phone that Google does not reach hears of it too, only later.
 */
object Elsewhere {
    private const val WORK = "elsewhere"
    /** The most often that Android repeats anything. Asleep it comes more seldom. */
    private const val EVERY = 15L
    /** A receiver has ten seconds, and what is not done by then is done by a piece of work. */
    private const val WAKE = 8_000

    private fun file(ctx: Context) = File(ctx.noBackupFilesDir, WORK)
    /** Under a key that also opens on a locked phone: what is to be right there has to be read there. */
    private fun read(ctx: Context): JSONObject? = if (!file(ctx).exists()) null else Look.again { JSONObject(String(Envelope.open(file(ctx).readBytes(), WORK) { Locks.unlock(Locks.Name.LISTS, it) })) }
    private fun write(ctx: Context, o: JSONObject) = file(ctx).writeWhole(Envelope.close(o.toString().toByteArray(), WORK) { Locks.lock(Locks.Name.LISTS, it) })
    private fun JSONObject.pair() = Sealed.Pair(getString("mine").bytes(), getString("key").bytes(), getString("auth").bytes())

    /** This phone's key for what is left for it: the open half, and the word beside it. Made once, and the other half stays here. */
    @Synchronized
    fun pair(ctx: Context): Sealed.Pair {
        runCatching { read(ctx) }.getOrNull()?.let { return it.pair() }
        return Sealed.pair().also { write(ctx, JSONObject().put("mine", it.mine.base64()).put("key", it.key.base64()).put("auth", it.auth.base64()).put("after", 0L)) }
    }

    /** With this token it looks from now on. Null: this phone may not ring any more, and everything of it goes. */
    @Synchronized
    fun look(ctx: Context, token: String?) {
        val work = WorkManager.getInstance(ctx)
        if (token == null) { work.cancelUniqueWork(WORK); work.cancelUniqueWork(ONCE); file(ctx).delete(); Locks.remove(Locks.Name.LISTS); Woken.end(ctx); return }
        pair(ctx); write(ctx, read(ctx)!!.put("token", token))
        val often = PeriodicWorkRequestBuilder<ElsewhereWorker>(EVERY, TimeUnit.MINUTES).setConstraints(online).build()
        work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, often)
    }
    private const val ONCE = "elsewhere-once"
    private val online get() = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
    /** As soon as there is a connection. */
    fun soon(ctx: Context) { WorkManager.getInstance(ctx).enqueueUniqueWork(ONCE, ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<ElsewhereWorker>().setConstraints(online).build()) }

    /**
     * Something has begun to ring this moment, on time. Was it settled on another device meanwhile? Then it goes quiet again, and the tone has hardly begun: it grows from nothing. Without a connection, without an answer, or in doubt it goes on ringing.
     * Android lets an app whose exact alarm has just gone off reach the network for ten seconds, also in its deepest sleep. The look has a thread of its own and no receiver waits for it, because the next ring would wait behind that receiver.
     * So the phone is held awake for as long as the look may take, and no longer.
     */
    fun atRing(ctx: Context) {
        if (!file(ctx).exists()) return
        val app = ctx.applicationContext; val awake = app.getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "vidura:look").apply { setReferenceCounted(false); acquire(AT_RING * 2L + 2_000) }
        thread { try { runCatching { now(app, AT_RING) } } finally { awake.release() } }
    }
    private const val AT_RING = 4_000

    /** One look. False: nobody answered, and it is worth asking again. */
    fun now(ctx: Context, wait: Int = 20_000): Boolean = synchronized(looking) {
        val me = read(ctx) ?: return true; val token = me.text("token") ?: return true; val ask = Look.Ask(Look.ours(ctx), wait)
        val said = try { ask.left(token, me.getLong("after"), me.text("got")?.bytes()) } catch (_: Look.Shut) { return true } catch (_: Exception) { return false }
        val body = said["body"] as? ByteArray ?: return true; val n = said["n"] as? Long ?: return true
        // One that does not open was locked for a key that this phone had before, or is no list of ours. The next one is another.
        val left = try { JSONObject(String(Look.inflate(Sealed.open(body, me.pair()))!!)) } catch (_: Exception) { keep(ctx, token, n, null); return true }
        if (left.optInt("v") != 1) { keep(ctx, token, n, null); return true }      // from a later version, which the app reads once it is updated
        // The sign goes back only when this phone rings by that list, or by one that knows all that stands in it.
        val got = left.getString("got").takeIf { Bell.hear(ctx, left.getJSONObject("agenda"), left.getJSONObject("seen").texts()) }
        keep(ctx, token, n, got); if (got != null) runCatching { ask.left(token, n, got.bytes()) }      // if this is lost, the next look says it
        true
    }
    private val looking = Any()
    @Synchronized
    private fun keep(ctx: Context, token: String, n: Long, got: String?) { val now = read(ctx) ?: return; if (now.text("token") == token) write(ctx, now.put("after", n).put("got", got)) }

    /** Google woke this phone. Nobody else can call this. */
    fun woken(ctx: Context) { if (runCatching { now(ctx, WAKE) }.getOrDefault(false)) return; soon(ctx) }
}

class ElsewhereWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    override suspend fun doWork(): Result = if (withContext(Dispatchers.IO) { runCatching { Elsewhere.now(applicationContext) }.getOrDefault(false) } || runAttemptCount >= 5) Result.success() else Result.retry()
}
