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
import android.media.AudioAttributes
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.os.PowerManager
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
    fun hear(ctx: Context, agenda: JSONObject, seen: Map<String, String>): Boolean {
        val (how, silent) = synchronized(this) {
            val was = read(ctx); val how = if (was.seen.isEmpty()) Rings.Next.NEITHER else was.beside(seen)      // a page from before this says nothing, and nobody knows what it had read
            val rang = ringing(ctx).mapTo(HashSet()) { it.tag }; val gone = if (how == Rings.Next.TAKE) put(ctx, was, was.withOwn(Rings.entries(agenda.getJSONArray("entries"))), seen, agenda) else emptySet()
            if (gone.isNotEmpty()) Notes.add(ctx) { gone.filter { !it.startsWith("#") }.fold(this) { n, key -> n.with(System.currentTimeMillis(), "elsewhere", key) } }
            how to gone.any { it in rang }
        }
        if (silent) aloud(ctx); return how != Rings.Next.NEITHER
    }

    /**
     * What was settled on another device took its sound along. Of several that ring at one minute Android plays one alone, and that one may have been it: then a tablet that nobody has taken would stand there in silence.
     * So what still rings begins once more. Nobody waits for the second that Android asks for between two sounds: another ring may come meanwhile.
     */
    private fun aloud(ctx: Context) { Thread.sleep(SECOND); synchronized(this) { ringing(ctx).firstOrNull()?.let { n -> notes(ctx).notify(n.tag, TAG_ID, n.notification); heard(); mind(ctx) } } }

    /** What has gone from the screen with it. */
    private fun put(ctx: Context, was: Rings, entries: List<Ring>, seen: Map<String, String>, agenda: JSONObject): Set<String> {
        val rang = agenda.optJSONObject("rang")
        val over = agenda.getJSONArray("over").strings(); val open = rang?.getJSONArray("open")?.strings().orEmpty()
        val next = was.replaced(entries, System.currentTimeMillis(), seen, over, open, rang?.optJSONObject("last")?.longs().orEmpty())
        write(ctx, next)
        val gone = if (rang == null) emptySet() else next.withdrawn(entries + next.later.values, open, rang.getLong("since"))
        val stood = notes(ctx).activeNotifications.filter { it.id == TAG_ID }.mapTo(HashSet()) { it.tag }
        for (key in gone + over) notes(ctx).cancel(key, TAG_ID)
        ring(ctx); return (gone + over).filterTo(HashSet()) { it in stood }
    }

    /** Shows what is due and sets the next alarms. Safe to call at any time and as often as you like: a ring is shown once. True: something was shown. */
    @Synchronized
    fun ring(ctx: Context): Boolean {
        val now = System.currentTimeMillis(); val rings = read(ctx)
        // The next alarm first. Should showing one fail, the ones after it still come.
        arm(ctx, rings, now)
        channels(ctx)
        val due = rings.due(now)
        if (due.isEmpty()) return false
        if (!notes(ctx).areNotificationsEnabled()) { Notes.add(ctx) { shut(now, due) }; return false }
        show(ctx, due) { notification(ctx, it) }
        write(ctx, rings.shown(due))
        Notes.add(ctx) { rang(now, due) }; return true
    }

    /**
     * Android lets an app make one sound in a second and keeps the next one silent. So what rings comes before what only has the short sound, and waits out the second of anything of ours that was heard just now: a tablet may not be silent because a note came first.
     * Two that ring at one minute are one sound by the same rule.
     */
    private fun show(ctx: Context, due: List<Ring>, notice: (Ring) -> Notification) {
        val inOrder = Rings.loudFirst(due); if (inOrder.first().channel != Channel.REST) Thread.sleep((heard + SECOND - SystemClock.elapsedRealtime()).coerceIn(0, SECOND))
        for (r in inOrder) { stilled -= r.key; notes(ctx).notify(r.key, TAG_ID, notice(r)) }; heard(); if (inOrder.first().channel != Channel.REST) mind(ctx)
    }
    @Volatile private var heard = -SECOND
    /** Something of ours has just made a sound, here or for a group. */
    fun heard() { heard = SystemClock.elapsedRealtime() }

    /** For `Places`, which has to know what still waits. */
    internal fun rings(ctx: Context) = read(ctx)

    /** A place calls these before their hour. They take the place of the ring of that hour, so nothing rings twice. */
    @Synchronized
    fun early(ctx: Context, calls: List<Early>) {
        val now = System.currentTimeMillis(); val rings = read(ctx); val due = rings.early(calls, now)
        if (due.isEmpty() || !notes(ctx).areNotificationsEnabled()) return
        channels(ctx)
        show(ctx, due) { notification(ctx, it, now) }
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
        notes(ctx).cancel(key, TAG_ID); hush(ctx, key, rings.shown[entry]?.at)
        arm(ctx, rings, System.currentTimeMillis())
        if (about != null) Notes.add(ctx) { with(System.currentTimeMillis(), "answered", about, if (closes) "later" else "done") }
    }

    /**
     * Somebody is here: `key` was answered, swiped away or opened, and its sound has gone with it. What rang beside it goes quiet too, and stands there still.
     * Android has no word for "be quiet and stay", so the notice is taken away and put back as one that makes no sound.
     * `at`: the minute of `key`. Android may pass on a swipe seconds late, and then another reminder may just have begun: one that came after it, and that nobody can have heard yet, goes on (1 January 2027). Without it everything goes quiet, as for a call.
     */
    @Synchronized
    fun hush(ctx: Context, key: String, at: Long? = null) {
        for (n in ringing(ctx)) if (n.tag != key && !Rings.unheard(n.notification.`when`, at, System.currentTimeMillis() - n.postTime)) {
            stilled += n.tag; notes(ctx).cancel(n.tag, TAG_ID); notes(ctx).notify(n.tag, TAG_ID, silent(ctx, n.notification))
        }
    }
    /** What `hush` and `unbroken` have put back, by key, until it rings anew. */
    private val stilled = HashSet<String>()
    /**
     * Swiped away. Two that are swiped away one right after the other, or all at once: the first makes the second quiet by putting it back, and it may have been gone already by then.
     * So its own word that it was swiped away takes it off once more. Only one that was put back here: a tablet that rings anew under the same name meanwhile is another notice, and stays.
     */
    @Synchronized
    fun swiped(ctx: Context, key: String, at: Long?) { if (stilled.remove(key)) notes(ctx).cancel(key, TAG_ID); hush(ctx, key, at) }
    private fun silent(ctx: Context, n: Notification) = Notification.Builder.recoverBuilder(ctx, n).setGroup(HUSHED).setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY).build()
    /** The notices whose minute is not over, and that nobody has made quiet. */
    private fun ringing(ctx: Context) = System.currentTimeMillis().let { now -> notes(ctx).activeNotifications.filter { it.id == TAG_ID && it.notification.channelId in LOUD && it.notification.group != HUSHED && now - it.postTime < LASTS } }
    /**
     * Android itself keeps a reminder out of a call that is going on, but goes on with one that had begun before. So for as long as it rings we look every five seconds, the least that Android allows, whether somebody calls or speaks, and then it is quiet and stands there.
     * Whether a call is on is no secret that needs a leave; who calls is, and nobody asks.
     */
    fun mind(ctx: Context) {
        if (ringing(ctx).isEmpty() && SystemClock.elapsedRealtime() - heard > SECOND) return
        if (ctx.getSystemService(AudioManager::class.java).mode != AudioManager.MODE_NORMAL) hush(ctx, "") else unbroken(ctx)      // and looked at once more: a notice that was shown this moment is not on Android's list yet
        val alarms = ctx.getSystemService(AlarmManager::class.java); val look = PendingIntent.getBroadcast(ctx, 5, Intent(ctx, RingReceiver::class.java).setAction(MIND), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        if (alarms.canScheduleExactAlarms()) alarms.setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + 5000, look)
    }

    /**
     * Android plays the sound of one notice at a time, of all apps together: a message that comes in while a tablet rings takes the place of the tone, and the tone does not come back (docs/decisions/272).
     * So where no alarm is heard any more although one should be, it begins again (`Rings.beginsAgain` says when). One that the person gave another sound is left alone: that sound may be short, and over.
     */
    @Synchronized
    private fun unbroken(ctx: Context) {
        val n = ringing(ctx).firstOrNull() ?: return; val audio = ctx.getSystemService(AudioManager::class.java); val now = System.currentTimeMillis(); val had = n.notification.extras; val first = had.getLong(FIRST, n.postTime); val tries = had.getInt(TRIES)
        val heard = audio.activePlaybackConfigurations.any { it.audioAttributes.usage == AudioAttributes.USAGE_ALARM }
        val may = audio.getStreamVolume(AudioManager.STREAM_ALARM) > 0 && notes(ctx).currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_NONE && notes(ctx).getNotificationChannel(n.notification.channelId)?.let { it.sound == tone(ctx) && it.importance >= NotificationManager.IMPORTANCE_DEFAULT } == true
        if (!Rings.beginsAgain(heard, may, ctx.getSystemService(PowerManager::class.java).isInteractive, now - n.postTime, now - first, tries)) return
        stilled += n.tag; notes(ctx).notify(n.tag, TAG_ID, Notification.Builder.recoverBuilder(ctx, n.notification).setOnlyAlertOnce(false).addExtras(Bundle().apply { putLong(FIRST, first); putInt(TRIES, tries + 1) }).build()); heard()
    }
    private fun tone(ctx: Context) = Uri.parse("android.resource://${ctx.packageName}/raw/reminder")

    /** The app was opened by a tap on this one. Any app can say so of any name, so one that did not ring here hushes nothing. */
    fun opened(ctx: Context, entry: String) { read(ctx).shown[entry]?.let { hush(ctx, it.key, it.at) } }

    /** Put off on the notice. The new ring is written in the same moment in which the old one is silent, so neither is lost when the phone stops here. Where it would come too late, nothing changes and the notice stays, without that button. */
    @Synchronized
    fun later(ctx: Context, r: Ring, b: Ring.Button) {
        val now = System.currentTimeMillis(); val zone = ZoneId.systemDefault(); val to = b.again?.time(now, zone)
        if (to == null) { channels(ctx); notes(ctx).cancel(r.key, TAG_ID); notes(ctx).notify(r.key, TAG_ID, silent(ctx, notification(ctx, r.copy(buttons = r.buttons - b), now))); hush(ctx, r.key, r.at); return }
        val next = r.later(to, b, zone); val about = r.about
        // Only a tablet keeps its hour, and then there is nothing to file.
        val fact = if (b.again.stays || about == null) null else Inbox.fact("reminder", "answered", JSONObject().put("entry", r.id).put("about", about).put("button", b.key).put("then", to).put("rang", JSONArray(next.rang)), id = "reminder:${r.key}@$now")
        if (fact != null) Inbox.add(ctx, fact)
        val rings = read(ctx).putOff(fact?.getString("id"), next, b.key, now)
        write(ctx, rings)
        notes(ctx).cancel(r.key, TAG_ID); hush(ctx, r.key, r.at)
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

    /**
     * The sound is a file that lasts just under a minute, grows, and ends by itself (packages/phone/src/tone.ts): nothing of ours has to be awake to stop it. It goes with the notice, whoever takes that away.
     * It counts as an alarm, so Android plays it at the alarm's loudness, also on silent, and keeps it back where the person keeps alarms back. By its name and not its number, which another version may give to another file.
     */
    private fun channels(ctx: Context) {
        val all = notes(ctx); val tone = tone(ctx); val alarm = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
        for ((c, name) in listOf(Channel.TABLETS to R.string.channel_tablets, Channel.TASKS to R.string.channel_tasks)) {
            val old = if (all.getNotificationChannel(c.id) == null) all.getNotificationChannel(c.from) else null; val sounds = old == null || old.sound != null
            all.createNotificationChannel(NotificationChannel(c.id, ctx.getString(name), c.importance(old?.importance)).apply {
                description = ctx.getString(R.string.channel_rings); setSound(if (sounds) tone else null, alarm); enableVibration(sounds); if (sounds) vibrationPattern = Channel.TOUCH
            })
        }
        all.createNotificationChannel(NotificationChannel(Channel.REST.id, ctx.getString(R.string.channel_rest), NotificationManager.IMPORTANCE_DEFAULT))
        // With a channel go the notices that stand in it. So the old one waits until its last is answered.
        for (id in Channel.over(all.notificationChannels.map { it.id }, all.activeNotifications.map { it.notification.channelId })) all.deleteNotificationChannel(id)
    }

    private fun notification(ctx: Context, r: Ring, at: Long = r.at, quiet: Boolean = false): Notification {
        fun base(says: Ring.Words, buttons: List<Pair<Ring.Button, String>>) = Notification.Builder(ctx, r.channel.id).setSmallIcon(R.drawable.ic_mark).setColor(ctx.getColor(R.color.now))
            .setContentTitle(says.title).setWhen(at).setShowWhen(true)
            .setCategory(if (r.channel == Channel.REST) Notification.CATEGORY_REMINDER else Notification.CATEGORY_ALARM).setAutoCancel(true).setOnlyAlertOnce(quiet).setContentIntent(Opening.reminder(ctx, r)).setDeleteIntent(away(ctx, r))
            .apply { says.text?.let { setContentText(it).setStyle(Notification.BigTextStyle().bigText(it)) }; for ((b, label) in buttons) addAction(action(ctx, r, b, label)) }
        val locked = base(r.says(toLocked = true), r.buttons(toLocked = true)).build()
        // On a lock screen that hides what is private Android draws one line of the public version, and no button of it. "Taken" has to be there, so a ring that comes then is the short one itself,
        // and its own words take its place once the phone is open (`unlocked`). Where the person lets their lock screen show everything, it says at once what it is about.
        // It is public, or Android would put the name of the app in its place and no button: there is nothing in it that a locked screen may not show.
        if (locked(ctx) && !showsAll(ctx)) { look(ctx, 0); return base(r.says(toLocked = true), r.buttons(toLocked = true)).setVisibility(Notification.VISIBILITY_PUBLIC).addExtras(Bundle().apply { putBoolean(SHORT, true) }).build() }
        return base(r.says(toLocked = false), r.buttons(toLocked = false)).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(locked).build()
    }

    private fun away(ctx: Context, r: Ring) = PendingIntent.getBroadcast(ctx, 0, Intent(ctx, RingReceiver::class.java).setAction(AWAY).setData(Uri.fromParts("ring", r.id, null)).putExtra("key", r.key).putExtra("at", r.at).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)   // in front: it waits behind nobody else's work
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
    const val AWAY = "day.vidura.app.AWAY"
    const val MIND = "day.vidura.app.MIND"
    private const val HUSHED = "hushed"
    private const val FIRST = "day.vidura.first"
    private const val TRIES = "day.vidura.tries"
    private val LOUD = setOf(Channel.TABLETS.id, Channel.TASKS.id)
    private const val LASTS = 70_000L
    private const val SECOND = 1_200L
    const val OPENED = "day.vidura.app.OPENED"
    private const val SHORT = "day.vidura.short"
}

/** An alarm went off, a button was pressed, a notice was swiped away, the phone started or the app was updated. Alarms do not live through the last two. */
class RingReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val woken = System.currentTimeMillis()
        if (intent.action == Bell.MIND) return Bell.mind(ctx)
        if (intent.action == Bell.AWAY) return Bell.swiped(ctx, intent.getStringExtra("key") ?: return, intent.getLongExtra("at", 0).takeIf { it > 0 })
        if (intent.action == Bell.OPENED) { Bell.unlocked(ctx, intent.getIntExtra("tries", 0)); return }
        val ring = intent.getStringExtra("ring")?.let { Ring.of(JSONObject(it)) }; val again = ring?.buttons?.find { it.key == intent.getStringExtra("button") && it.again != null }
        if (intent.action == Bell.PRESS && again != null) Bell.later(ctx, ring, again)
        else if (intent.action == Bell.PRESS) Bell.answer(ctx, intent.getStringExtra("entry") ?: return, intent.getStringExtra("key") ?: return, intent.getStringExtra("button") ?: return, intent.getBooleanExtra("closes", false))
        else if (Bell.ring(ctx) && intent.action == Bell.RING) Elsewhere.atRing(ctx)      // it rings already, and nothing that comes of the look is waited for
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) runCatching { Focus.wake(ctx) }
        if (intent.action == Intent.ACTION_LOCKED_BOOT_COMPLETED || intent.action == Intent.ACTION_BOOT_COMPLETED) Notes.add(ctx) { with(woken, "started") }
        // The hours are set. What a place has to say comes after them, and cannot hold them up. Before the first unlock it has nothing to say.
        runCatching { waitFor(Places.wake(ctx, anew = intent.action != Bell.PRESS && intent.action != Bell.RING, restarted = intent.action == Intent.ACTION_BOOT_COMPLETED)) }
    }
}
