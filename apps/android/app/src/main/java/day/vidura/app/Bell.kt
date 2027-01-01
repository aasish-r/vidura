package day.vidura.app

import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.SystemClock
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.time.ZoneId

/**
 * Rings what the core wrote, when it said. Android keeps only two alarms for us, the next exact one and the next of the rest: when one
 * goes off, the one after it is set. Everything here also works before the first unlock after a restart, so it stays in the storage and
 * under the key that are there by then. That storage holds the words of the reminders and nothing else.
 */
object Bell {
    private const val TAG_ID = 1
    private fun file(ctx: Context) = File(ctx.createDeviceProtectedStorageContext().filesDir, "agenda")
    private fun notes(ctx: Context) = ctx.getSystemService(NotificationManager::class.java)

    /** An agenda that cannot be read is an empty one. The core writes it anew each time the app opens. */
    private fun read(ctx: Context): Rings = runCatching { Rings.of(String(Locks.unlock(Locks.Name.AGENDA, file(ctx).readBytes()))) }.getOrDefault(Rings())
    private fun write(ctx: Context, r: Rings) = file(ctx).writeWhole(Locks.lock(Locks.Name.AGENDA, r.json().toByteArray()))

    /** The core's agenda, whole. A page that has just come back may not have read yet what another device changed, and the list that this device left is here already: then that one stands, and the page writes again as soon as it has read it. */
    @Synchronized
    fun set(ctx: Context, agenda: JSONObject) {
        val was = read(ctx); val seen = agenda.optJSONObject("seen")?.texts().orEmpty(); val entries = Rings.entries(agenda.getJSONArray("entries"))
        if (seen.isNotEmpty() && was.seen != seen && was.beside(seen) == Rings.Next.HERE) { write(ctx, was.copy(entries = was.entries.filter { !it.own } + entries.filter { it.own })); ring(ctx) } else put(ctx, was, entries, seen, agenda)
    }

    /** A list that another device left for this phone. True: it rings by it from now on, or by one that knows as much. */
    @Synchronized
    fun hear(ctx: Context, agenda: JSONObject, seen: Map<String, String>): Boolean {
        val was = read(ctx); val how = if (was.seen.isEmpty()) Rings.Next.NEITHER else was.beside(seen)      // a page from before this says nothing, and nobody knows what it had read
        if (how == Rings.Next.TAKE) put(ctx, was, was.withOwn(Rings.entries(agenda.getJSONArray("entries"))), seen, agenda); return how != Rings.Next.NEITHER
    }

    private fun put(ctx: Context, was: Rings, entries: List<Ring>, seen: Map<String, String>, agenda: JSONObject) {
        val rang = agenda.optJSONObject("rang")
        val over = agenda.getJSONArray("over").strings(); val open = rang?.getJSONArray("open")?.strings().orEmpty()
        val next = was.replaced(entries, System.currentTimeMillis(), seen, over, open, rang?.optJSONObject("last")?.longs().orEmpty())
        write(ctx, next)
        val gone = if (rang == null) emptySet() else next.withdrawn(entries + next.later.values, open, rang.getLong("since"))
        for (key in gone + over) notes(ctx).cancel(key, TAG_ID)
        ring(ctx)
    }

    /** Shows what is due and sets the next alarms. Safe to call at any time and as often as you like: a ring is shown once. */
    @Synchronized
    fun ring(ctx: Context) {
        val now = System.currentTimeMillis(); val rings = read(ctx)
        // The next alarm first. Should showing one fail, the ones after it still come.
        arm(ctx, rings, now)
        val due = rings.due(now)
        if (due.isEmpty()) return
        if (!notes(ctx).areNotificationsEnabled()) { Notes.add(ctx) { shut(now, due) }; return }
        channels(ctx)
        for (r in due) notes(ctx).notify(r.key, TAG_ID, notification(ctx, r))
        write(ctx, rings.shown(due))
        Notes.add(ctx) { rang(now, due) }
    }

    /** For `Places`, which has to know what still waits. */
    internal fun rings(ctx: Context) = read(ctx)

    /** A place calls these before their hour. They take the place of the ring of that hour, so nothing rings twice. */
    @Synchronized
    fun early(ctx: Context, calls: List<Early>) {
        val now = System.currentTimeMillis(); val rings = read(ctx); val due = rings.early(calls, now)
        if (due.isEmpty() || !notes(ctx).areNotificationsEnabled()) return
        channels(ctx)
        for (r in due) notes(ctx).notify(r.key, TAG_ID, notification(ctx, r, now))
        write(ctx, rings.shown(due).also { arm(ctx, it, now) })
        Notes.add(ctx) { rang(now, due) }
    }

    /** A button was pressed. The answer goes to the inbox first; if that fails the ring stays where it is, to be pressed again. */
    @Synchronized
    fun answer(ctx: Context, entry: String, key: String, button: String, closes: Boolean) {
        val about = key.takeUnless { it.startsWith("#") }
        val fact = Inbox.fact("reminder", "answered", JSONObject().put("entry", entry).put("about", about).put("button", button), id = "reminder:$key@${System.currentTimeMillis()}")
        if (!closes) Inbox.add(ctx, fact)
        val rings = read(ctx).pressed(fact.getString("id"), key, closes, button, System.currentTimeMillis())
        write(ctx, rings)
        notes(ctx).cancel(key, TAG_ID)
        arm(ctx, rings, System.currentTimeMillis())
        if (about != null) Notes.add(ctx) { with(System.currentTimeMillis(), "answered", about, if (closes) "later" else "done") }
    }

    /** Put off on the notice. The new ring is written in the same moment in which the old one is silent, so neither is lost when the phone stops here. Where it would come too late, nothing changes and the notice stays, without that button. */
    @Synchronized
    fun later(ctx: Context, r: Ring, b: Ring.Button) {
        val now = System.currentTimeMillis(); val zone = ZoneId.systemDefault(); val to = b.again?.time(now, zone)
        if (to == null) { channels(ctx); notes(ctx).notify(r.key, TAG_ID, notification(ctx, r.copy(buttons = r.buttons - b), now, quiet = true)); return }
        val next = r.later(to, b, zone); val about = r.about
        // Only a tablet keeps its hour, and then there is nothing to file.
        val fact = if (b.again.stays || about == null) null else Inbox.fact("reminder", "answered", JSONObject().put("entry", r.id).put("about", about).put("button", b.key).put("then", to).put("rang", JSONArray(next.rang)), id = "reminder:${r.key}@$now")
        if (fact != null) Inbox.add(ctx, fact)
        val rings = read(ctx).putOff(fact?.getString("id"), next, b.key, now)
        write(ctx, rings)
        notes(ctx).cancel(r.key, TAG_ID)
        arm(ctx, rings, now)
        if (about != null) Notes.add(ctx) { with(now, "answered", about, "later") }
    }

    /** The core has these answers on disk. */
    @Synchronized
    fun filed(ctx: Context, facts: Set<String>) { read(ctx).let { if (it.answers.keys.any(facts::contains)) write(ctx, it.filed(facts)) } }

    fun mayBeExact(ctx: Context) = ctx.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

    private fun arm(ctx: Context, rings: Rings, now: Long) {
        val alarms = ctx.getSystemService(AlarmManager::class.java)
        for (exact in listOf(true, false)) {
            val wake = PendingIntent.getBroadcast(ctx, if (exact) 1 else 2, Intent(ctx, RingReceiver::class.java).setAction(RING), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val at = rings.next(now, exact)
            when {
                at == null -> alarms.cancel(wake)
                exact && alarms.canScheduleExactAlarms() -> alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake)
                else -> alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake)
            }
        }
    }

    private fun channel(r: Ring) = if (r.loud) "exact" else "rest"
    private fun channels(ctx: Context) = notes(ctx).createNotificationChannels(listOf(
        NotificationChannel("exact", ctx.getString(R.string.channel_exact), NotificationManager.IMPORTANCE_HIGH),
        NotificationChannel("rest", ctx.getString(R.string.channel_rest), NotificationManager.IMPORTANCE_DEFAULT),
    ))

    private fun notification(ctx: Context, r: Ring, at: Long = r.at, quiet: Boolean = false): Notification {
        fun base(says: Ring.Words, buttons: List<Pair<Ring.Button, String>>) = Notification.Builder(ctx, channel(r)).setSmallIcon(R.drawable.ic_mark).setColor(ctx.getColor(R.color.now))
            .setContentTitle(says.title).setWhen(at).setShowWhen(true)
            .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setOnlyAlertOnce(quiet).setContentIntent(Opening.reminder(ctx, r))
            .apply { says.text?.let { setContentText(it).setStyle(Notification.BigTextStyle().bigText(it)) }; for ((b, label) in buttons) addAction(action(ctx, r, b, label)) }
        val locked = base(r.says(toLocked = true), r.buttons(toLocked = true)).build()
        // On a lock screen that hides what is private Android draws one line of the public version, and no button of it. "Taken" has to be there, so a ring that comes then is the short one itself,
        // and its own words take its place once the phone is open (`unlocked`). Where the person lets their lock screen show everything, it says at once what it is about.
        // It is public, or Android would put the name of the app in its place and no button: there is nothing in it that a locked screen may not show.
        if (locked(ctx) && !showsAll(ctx)) { look(ctx, 0); return base(r.says(toLocked = true), r.buttons(toLocked = true)).setVisibility(Notification.VISIBILITY_PUBLIC).addExtras(Bundle().apply { putBoolean(SHORT, true) }).build() }
        return base(r.says(toLocked = false), r.buttons(toLocked = false)).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(locked).build()
    }

    private fun locked(ctx: Context) = ctx.getSystemService(KeyguardManager::class.java).isDeviceLocked
    /** The person's own switch in the phone's settings. Whatever is not surely a yes is a no. */
    private fun showsAll(ctx: Context) = runCatching { Settings.Secure.getInt(ctx.contentResolver, "lock_screen_allow_private_notifications", 0) == 1 }.getOrDefault(false)

    /** Looks in a moment whether the phone was opened. This alarm wakes no phone: one that sleeps is not being opened. Android tells an app that is closed nothing of it. After ten minutes of a phone that is awake and locked it is given up. */
    private fun look(ctx: Context, tries: Int) {
        val alarms = ctx.getSystemService(AlarmManager::class.java); if (tries > 200) return
        val then = PendingIntent.getBroadcast(ctx, 3, Intent(ctx, RingReceiver::class.java).setAction(OPENED).putExtra("tries", tries + 1), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val at = SystemClock.elapsedRealtime() + 3000; if (alarms.canScheduleExactAlarms()) alarms.setExact(AlarmManager.ELAPSED_REALTIME, at, then) else alarms.set(AlarmManager.ELAPSED_REALTIME, at, then)
    }
    /** The phone is open: what rang while it was locked says what it is about, without a sound. */
    @Synchronized
    fun unlocked(ctx: Context, tries: Int = 0) {
        val short = notes(ctx).activeNotifications.filter { it.id == TAG_ID && it.notification.extras.getBoolean(SHORT) }; if (short.isEmpty()) return
        if (locked(ctx)) { look(ctx, tries); return }
        val rings = read(ctx)
        for (s in short) rings.up(s.tag)?.let { notes(ctx).notify(s.tag, TAG_ID, notification(ctx, it, s.notification.`when`, quiet = true)) }
    }

    private fun action(ctx: Context, r: Ring, b: Ring.Button, says: String): Notification.Action {
        // The address makes each button its own. Android would otherwise hand all of them the last one's extras.
        val press = Intent(ctx, RingReceiver::class.java).setAction(PRESS).setData(Uri.fromParts("ring", r.id, b.key))
            .putExtra("entry", r.id).putExtra("key", r.key).putExtra("button", b.key).putExtra("closes", b.closes).apply { if (b.again != null) putExtra("ring", r.json().toString()) }
        return Notification.Action.Builder(null, says, PendingIntent.getBroadcast(ctx, 0, press, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
            .setAuthenticationRequired(!b.whileLocked).build()
    }

    const val RING = "day.vidura.app.RING"
    const val PRESS = "day.vidura.app.PRESS"
    const val OPENED = "day.vidura.app.OPENED"
    private const val SHORT = "day.vidura.short"
}

/** An alarm went off, a button was pressed, the phone started or the app was updated. Alarms do not live through the last two. */
class RingReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val woken = System.currentTimeMillis()
        if (intent.action == Bell.OPENED) { Bell.unlocked(ctx, intent.getIntExtra("tries", 0)); return }
        val ring = intent.getStringExtra("ring")?.let { Ring.of(JSONObject(it)) }; val again = ring?.buttons?.find { it.key == intent.getStringExtra("button") && it.again != null }
        if (intent.action == Bell.PRESS && again != null) Bell.later(ctx, ring, again)
        else if (intent.action == Bell.PRESS) Bell.answer(ctx, intent.getStringExtra("entry") ?: return, intent.getStringExtra("key") ?: return, intent.getStringExtra("button") ?: return, intent.getBooleanExtra("closes", false))
        else Bell.ring(ctx)
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) runCatching { Focus.wake(ctx) }
        if (intent.action == Intent.ACTION_LOCKED_BOOT_COMPLETED || intent.action == Intent.ACTION_BOOT_COMPLETED) Notes.add(ctx) { with(woken, "started") }
        // The hours are set. What a place has to say comes after them, and cannot hold them up. Before the first unlock it has nothing to say.
        runCatching { waitFor(Places.wake(ctx, anew = intent.action != Bell.PRESS && intent.action != Bell.RING, restarted = intent.action == Intent.ACTION_BOOT_COMPLETED)) }
    }
}
