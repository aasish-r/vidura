package day.vidura.app

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject
import java.io.File
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/**
 * Asks "What pulled you here?" when an app that takes the person's time comes to the front during a focus they started (issue 191). It looks only while that focus runs.
 * It locks nobody out: the app is open all along, and whatever goes wrong here, nothing is asked.
 */
object Focus {
    private const val NAME = "focus"
    private const val ASK_ID = 4
    const val RUNS_ID = 3
    private const val RUNS = "focus"
    private const val ASKS = "pulled"

    private fun file(ctx: Context) = File(ctx.noBackupFilesDir, NAME)
    private fun notes(ctx: Context) = ctx.getSystemService(NotificationManager::class.java)
    /** As it lies on the disk. It is looked at every second, and opening the lock each time would cost the battery more than the looking. */
    private var held: Pull? = null
    /** What runs, or null. What cannot be read is no focus: the core writes it anew when the app opens. */
    @Synchronized fun read(ctx: Context): Pull? = held ?: runCatching { Pull.of(String(Envelope.open(file(ctx).readBytes(), NAME) { Locks.unlock(Locks.Name.FOCUS, it) })) }.getOrNull().also { held = it }
    private fun write(ctx: Context, p: Pull) { file(ctx).writeWhole(Envelope.close(p.json().toByteArray(), NAME) { Locks.lock(Locks.Name.FOCUS, it) }); held = p }

    @Volatile var watcher: FocusService? = null

    fun mayDraw(ctx: Context) = Settings.canDrawOverlays(ctx)

    /** The core's word on it: a focus, a new end of it, or none. */
    @Synchronized
    fun set(ctx: Context, focus: JSONObject?) {
        if (focus == null) return end(ctx)
        val now = Focusing.of(focus); val had = read(ctx); if (had != null && had.focus.id != now.id) away(ctx, had)
        val p = had?.replaced(now) ?: Pull(now)
        if (p.over(System.currentTimeMillis())) return end(ctx)
        // The agenda is written often, and mostly nothing of this has changed.
        if (p == had && watcher != null) return
        if (p != had) write(ctx, p)
        wake(ctx)
    }

    /** Nothing of it is left on the phone but, on its way to the records, how long they were away. `told`: that has gone there already. */
    @Synchronized
    fun end(ctx: Context, told: Boolean = false) {
        if (!told) read(ctx)?.let { away(ctx, it) }
        held = null; file(ctx).delete(); notes(ctx).cancel(ASK_ID)
        // One that Android has not started yet finds nothing to watch and ends by itself. Stopped before its first step, it would take the app down with it.
        watcher?.stopSelf()
    }

    /** Watches on, if there is something to watch and Android lets us see it. Also after a restart of the phone and after an update. */
    fun wake(ctx: Context) {
        val p = read(ctx) ?: return
        if (p.over(System.currentTimeMillis())) return end(ctx)
        if (Sources.screenAllowed(ctx)) ctx.startForegroundService(Intent(ctx, FocusService::class.java))
    }

    /** "I am done", on the quiet notice. The records hear of it with the minute it was pressed. */
    fun done(ctx: Context, focus: String) {
        val p = read(ctx)?.takeIf { it.focus.id == focus }
        Inbox.add(ctx, Inbox.fact("focus", "done", JSONObject().put("focus", focus).put("away", p?.let { minutes(ctx, it) }))); if (p != null) end(ctx, told = true)
    }
    /** Null where nobody could look: that is not known, and not none. */
    private fun minutes(ctx: Context, p: Pull): Long? = if (!Sources.screenAllowed(ctx)) null else runCatching { System.currentTimeMillis().let { p.away(signs(ctx, p.focus.from, it), it) } }.getOrNull()
    private fun away(ctx: Context, p: Pull) { val n = minutes(ctx, p) ?: return; Inbox.add(ctx, Inbox.fact("focus", "away", JSONObject().put("focus", p.focus.id).put("away", n))) }

    /** How long this app is left alone now. */
    @Synchronized fun quiet(ctx: Context, focus: String, app: String, why: String?, went: String?) { read(ctx)?.takeIf { it.focus.id == focus }?.let { write(ctx, it.answered(app, went, why, System.currentTimeMillis())) } }
    /** One question is over, answered or not. */
    fun file(ctx: Context, focus: String, app: String, why: String?, own: String?, went: String?, at: Long = System.currentTimeMillis()) = Inbox.add(ctx, Inbox.fact("focus", "pulled", Pull.fact(focus, app, why, own, went), at = at))

    /** What Android knows of the screen since then. */
    fun signs(ctx: Context, from: Long, to: Long): List<Sign> = buildList {
        val found = ctx.getSystemService(UsageStatsManager::class.java).queryEvents(from, to) ?: return@buildList; val e = UsageEvents.Event()
        while (found.getNextEvent(e)) when (e.eventType) { UsageEvents.Event.ACTIVITY_RESUMED -> add(Sign(e.timeStamp, e.packageName)); UsageEvents.Event.SCREEN_NON_INTERACTIVE -> add(Sign(e.timeStamp, null)) }
    }

    /** The notice that stands while a focus runs. A locked phone shows no name of anything. */
    fun running(ctx: Context, f: Focusing): Notification {
        notes(ctx).createNotificationChannel(NotificationChannel(RUNS, ctx.getString(R.string.channel_focus), NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
        fun base(title: String) = Notification.Builder(ctx, RUNS).setSmallIcon(R.drawable.ic_mark).setColor(ctx.getColor(R.color.now)).setContentTitle(title).setOngoing(true).setShowWhen(false)
            .setCategory(Notification.CATEGORY_PROGRESS).setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE).setContentIntent(Opening.focus(ctx))
        val done = Notification.Action.Builder(null, f.done, press(ctx, DONE, f.id, null, null)).setAuthenticationRequired(true).build()
        return base(f.running).addAction(done).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(base(f.locked).build()).build()
    }

    /** The same question where nothing may be shown over another app. There is room for three answers: the first two, and the one that keeps it quiet. */
    fun notice(ctx: Context, f: Focusing, app: Focusing.App, now: Long) {
        // Loud enough to be seen, and without a sound.
        notes(ctx).createNotificationChannel(NotificationChannel(ASKS, ctx.getString(R.string.channel_pulled), NotificationManager.IMPORTANCE_HIGH).apply { setSound(null, null); enableVibration(false); setShowBadge(false) })
        val n = Notification.Builder(ctx, ASKS).setSmallIcon(R.drawable.ic_mark).setColor(ctx.getColor(R.color.now)).setContentTitle(app.ask).setContentText(f.head(now)).setAutoCancel(true).setVisibility(Notification.VISIBILITY_SECRET)
            .setTimeoutAfter(Pull.OPENS).setContentIntent(Opening.focus(ctx)).setDeleteIntent(press(ctx, WHY, f.id, app.id, null))
        for (w in f.why.filter { !it.needs }.take(2) + f.why.filter { it.needs }.take(1)) n.addAction(Notification.Action.Builder(null, w.label, press(ctx, WHY, f.id, app.id, w.key)).build())
        notes(ctx).notify(ASK_ID, n.build())
    }

    fun answered(ctx: Context, focus: String, app: String, why: String?) { file(ctx, focus, app, why, null, Pull.OPEN); quiet(ctx, focus, app, why, Pull.OPEN); notes(ctx).cancel(ASK_ID) }

    /** The address makes each button its own. Android would otherwise hand all of them the last one's extras. */
    private fun press(ctx: Context, what: String, focus: String, app: String?, why: String?) = PendingIntent.getBroadcast(
        ctx, 0, Intent(ctx, FocusReceiver::class.java).setAction(what).setData(Uri.fromParts("focus", "$focus/$app", why)).putExtra("focus", focus).putExtra("app", app).putExtra("why", why), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    const val DONE = "day.vidura.app.FOCUS_DONE"
    const val WHY = "day.vidura.app.FOCUS_WHY"
}

/** A button on one of the two notices. */
class FocusReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val focus = intent.getStringExtra("focus") ?: return
        if (intent.action == Focus.DONE) Focus.done(ctx, focus)
        else { val app = intent.getStringExtra("app") ?: return; val why = intent.getStringExtra("why"); Focus.answered(ctx, focus, app, why) }
    }
}

/** Looks once a second which app is in front, while a focus runs and the screen is on. With a dark screen it does not look at all. */
class FocusService : Service() {
    private val main = Handler(Looper.getMainLooper())
    private val watch = HandlerThread("focus").apply { start() }
    private val looks = Handler(watch.looper)
    private var card: Card? = null
    /** Looks at their own words with the app's own rule, on a thread of its own: starting the small engine takes a moment, and the look goes on meanwhile. */
    private val alone = HandlerThread("care").apply { start() }
    private val reads = Handler(alone.looper)
    private val rule by lazy { Small(applicationContext, "care.js") }
    /** An answer is given, and not yet put away. */
    @Volatile private var closing = false
    /** The app whose question is on the screen. */
    @Volatile private var asked: String? = null
    private var front: String? = null
    /** The focus that was looked at last. */
    private var watched: String? = null
    /** They went away from a question without a word, at that moment. */
    private var left: Pair<String, Long>? = null
    private val screen = object : BroadcastReceiver() { override fun onReceive(ctx: Context, intent: Intent) = again(0) }

    override fun onBind(intent: Intent?): IBinder? = null
    override fun onCreate() { super.onCreate(); registerReceiver(screen, IntentFilter(Intent.ACTION_SCREEN_ON).apply { addAction(Intent.ACTION_USER_PRESENT) }, RECEIVER_NOT_EXPORTED) }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val p = Focus.read(this)
        // Android wants the notice within seconds of the start, and ends the app without it. So it comes first, also when there turns out to be nothing to watch.
        val shown = runCatching { startForeground(Focus.RUNS_ID, if (p == null) nothing() else Focus.running(this, p.focus), if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else ServiceInfo.FOREGROUND_SERVICE_TYPE_NONE) }.isSuccess
        if (!shown || Focus.read(this) == null) { stopSelf(); return START_NOT_STICKY }
        Focus.watcher = this
        again(0); return START_STICKY
    }
    private fun nothing(): Notification { getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("focus", getString(R.string.channel_focus), NotificationManager.IMPORTANCE_LOW)); return Notification.Builder(this, "focus").setSmallIcon(R.drawable.ic_mark).build() }

    /** Only the look itself is put off. An answer may be waiting its turn on the same thread, and has to be written down. */
    private val next = Runnable { runCatching(::look) }
    private fun again(after: Long) { looks.removeCallbacks(next); looks.postDelayed(next, after) }

    private fun look() {
        val now = System.currentTimeMillis(); val p = Focus.read(this)
        if (p == null || p.over(now)) { main.post(::off); watched?.let(::gone); Focus.end(this); return }
        // Another focus has begun meanwhile. What stood open belongs to the one before.
        watched?.takeIf { it != p.focus.id }?.let { was -> asked?.let { left = it to now; asked = null; main.post(::off) }; gone(was) }
        watched = p.focus.id
        val seen = p.copy(front = front).heard(Focus.signs(this, now - BACK, now + 1000)); front = seen.front
        val app = seen.asks(now); val was = asked
        // That they were there is all that is known. Back within a few seconds is the same visit: an app may show something of another one for a moment.
        left?.let { (of, at) -> if (app?.id == of) left = null else if (now - at > Pull.LEAVES) gone(p.focus.id) }
        when {
            was != null && front != was && !closing -> { asked = null; main.post(::off); gone(p.focus.id); left = was to now }
            was == null && app != null && !getSystemService(KeyguardManager::class.java).isKeyguardLocked -> ask(p, app, now)
        }
        if (getSystemService(PowerManager::class.java).isInteractive) again(EVERY)
    }

    private fun gone(focus: String) { left?.let { (of, at) -> Focus.file(this, focus, of, null, null, null, at) }; left = null }

    private fun ask(p: Pull, app: Focusing.App, now: Long) {
        if (!Focus.mayDraw(this)) { Focus.quiet(this, p.focus.id, app.id, null, Pull.OPEN); return Focus.notice(this, p.focus, app, now) }
        asked = app.id
        main.post {
            // No card is no question, and the app is simply open. The same app is left alone for five minutes then.
            val drawn = runCatching { Card(this, p.focus, app, now, { reads.post { runCatching { rule.start() } } }) { why, own, went -> over(p.focus.id, app.id, why, own, went) }.also { it.show(); card = it } }.isSuccess
            if (!drawn) { off(); Focus.quiet(this, p.focus.id, app.id, null, Pull.OPEN); asked = null }
        }
    }
    /** On the screen's thread. Nobody is left alone with some words, whatever they pressed: then the page with the numbers opens, and not only when they come to Vidura by themselves. */
    private fun over(focus: String, app: String, why: String?, own: String?, went: String) {
        if (asked != app || closing) return
        closing = true; if (own.isNullOrBlank()) return put(focus, app, why, own, went, false)
        // The card stays for that moment, because only an app with something on the screen may open a page. Where nothing answers in time, it goes on as ever, and the app itself looks once more when it has the words.
        val said = AtomicBoolean(); fun once(care: Boolean) { if (said.compareAndSet(false, true)) main.post { put(focus, app, why, own, went, care) } }
        main.postDelayed({ once(false) }, READS)
        reads.post { once(runCatching { rule.run("alone", JSONObject().put("words", own), READS)?.getJSONObject(0)?.getBoolean("care") }.getOrNull() == true) }
    }
    /** It is quiet about the app before the next look, and only then nothing is asked any more. */
    private fun put(focus: String, app: String, why: String?, own: String?, went: String, care: Boolean) {
        val ctx = applicationContext
        if (care) runCatching { startActivity(Opening.care(this, own!!)) } else if (went == Pull.BACK) runCatching { startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        off(); runCatching { Focus.quiet(this, focus, app, why, went) }; asked = null; closing = false
        // Vidura has them as a sentence then, and they are no reason to be counted. Where it did not open, they stay with the answer, and it looks at them when it has it.
        if (care) thread { Thread.sleep(OPENS); val still = Opening.left(); runCatching { Focus.file(ctx, focus, app, why, still, went) } }
        val file = { runCatching { Focus.file(ctx, focus, app, why, own, went) }; Unit }
        if (!care && !looks.post(file)) thread { file() }                           // the watcher ended in that very moment
        reads.post { runCatching { rule.close() } }
    }
    private fun off() { card?.let { runCatching { it.hide() } }; card = null }

    override fun onDestroy() {
        if (Focus.watcher === this) Focus.watcher = null
        unregisterReceiver(screen); looks.removeCallbacks(next); val of = watched
        looks.post { runCatching { of?.let(::gone) } }
        reads.post { runCatching { rule.close() } }; alone.quitSafely(); watch.quitSafely(); off(); super.onDestroy()
    }

    private companion object { const val EVERY = 1000L; /** Android hands some signs over late. */ const val BACK = 10_000L; const val READS = 2500L; const val OPENS = 4000L }
}

@CapacitorPlugin(name = "Focus")
class FocusPlugin : Plugin() {
    /** They may come back from the settings with a yes. */
    override fun handleOnResume() { runCatching { if (Focus.watcher == null) Focus.wake(context) } }
    /** Android has a page of its settings for each of the two, and tells a "no" from a "not asked" for neither. */
    @PluginMethod
    fun leave(call: PluginCall) = call.resolve(json("see" to if (Sources.screenAllowed(context)) "yes" else "ask", "over" to if (Focus.mayDraw(context)) "yes" else "ask"))
    @PluginMethod
    fun set(call: PluginCall) = call.answer { Focus.set(context, call.getString("focus")?.let(::JSONObject)); null }
}
