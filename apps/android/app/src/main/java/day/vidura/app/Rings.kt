package day.vidura.app

import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId

/**
 * When a button makes it ring again. Exactly one of `inMinutes`, `at` and `tomorrow` (a clock time, "07:30"). `last`: not after this.
 * `stays`: only the ring goes and nothing is filed, because the hour of a tablet is never moved by it. The core reckons the same where a browser was pressed (`againAt` in snooze.ts).
 */
data class Again(val inMinutes: Long? = null, val at: Long? = null, val tomorrow: String? = null, val last: Long? = null, val stays: Boolean = false, /** What a locked screen says then. */ val locked: String? = null, /** `body` was the minute that has gone by. */ val bare: Boolean = false) {
    /** Nothing: that would be too late, or is over. */
    fun time(now: Long, zone: ZoneId): Long? {
        val to = when {
            tomorrow != null -> {
                // Before four in the morning it is still the evening before: "Tomorrow" is then the day that has begun on the calendar.
                val clock = LocalTime.parse(tomorrow); var day = Instant.ofEpochMilli(now).atZone(zone).minusHours(4).toLocalDate().plusDays(1)
                while (day.atTime(clock).atZone(zone).toInstant().toEpochMilli() < now + 60 * MINUTE) day = day.plusDays(1)
                day.atTime(clock).atZone(zone).toInstant().toEpochMilli()
            }
            at != null -> at
            else -> (now / MINUTE + (inMinutes ?: 0)) * MINUTE
        }
        return to.takeIf { it > now && (last == null || it <= last) }
    }
    fun json(): JSONObject = JSONObject().put("in", inMinutes).put("at", at).put("tomorrow", tomorrow).put("last", last).put("stays", stays).put("locked", locked).put("bare", bare)
    companion object {
        const val MINUTE = 60_000L
        fun of(o: JSONObject) = Again(o.long("in"), o.long("at"), o.text("tomorrow"), o.long("last"), o.optBoolean("stays"), o.text("locked"), o.optBoolean("bare"))
    }
}

/** One entry of the agenda, exactly as the core wrote it. See `Entry` in packages/phone/src/index.ts. */
data class Ring(
    val id: String, val at: Long, val until: Long, val exact: Boolean, val about: String?,
    val title: String, val body: String?, val locked: String, val buttons: List<Button>, val go: String?, val after: String? = null, val soft: Boolean = false, val own: Boolean = false, val quiet: Boolean = false, /** It was put off: every minute at which it has rung for this before. */ val rang: List<Long> = emptyList(),
) {
    /** `open`: what it says on an open phone, where it may name whose tablet it is. `label` is for everybody to see. */
    data class Button(val key: String, val label: String, val whileLocked: Boolean, val closes: Boolean = false, val open: String? = null, val again: Again? = null)

    /** The buttons, each with what it says there. On a locked phone only those that may be pressed there, and never with a name. */
    fun buttons(toLocked: Boolean): List<Pair<Button, String>> = if (toLocked) buttons.filter { it.whileLocked }.map { it to it.label } else buttons.map { it to (it.open ?: it.label) }

    /** The same ring once more at `to`. Of a thing on the list it has the name that the core gives it at that hour, so that the two are one. */
    fun later(to: Long, b: Button, zone: ZoneId) = copy(
        id = if (b.again?.stays == true) "$key/again@$to" else "$key/${Instant.ofEpochMilli(to).atZone(zone).toLocalDateTime().toString().take(16)}",
        at = to, until = to + (until - at).coerceAtLeast(90 * Again.MINUTE), exact = true, after = null, rang = rang + at,
        locked = b.again?.locked ?: locked, body = if (b.again?.bare == true) null else body,
    )

    /** What an answer settles: everything about the same thing, or this ring alone. Also its place on the screen, so a second ring takes the place of the first. */
    val key get() = about ?: "#$id"

    /** What the notice says. For a locked phone it is `locked` and nothing beside it: `title` and `body` are the person's own words. */
    fun says(toLocked: Boolean) = if (toLocked) Words(locked) else Words(title, body ?: locked.takeIf { it != title })
    data class Words(val title: String, val text: String? = null)

    /** Where Android keeps how it sounds. Every hour that the person gave rings like an alarm (docs/decisions/253), a medicine and a thing on the list each with a setting of its own. What may drift, and a question that only waits, has the phone's short sound. */
    val channel get() = if (!exact || quiet) Channel.REST else if (soft) Channel.TASKS else Channel.TABLETS

    fun json(): JSONObject = JSONObject().put("id", id).put("at", at).put("until", until).put("exact", exact).put("about", about).put("title", title).put("body", body)
        .put("locked", locked).put("buttons", JSONArray(buttons.map { JSONObject().put("key", it.key).put("label", it.label).put("whileLocked", it.whileLocked).put("closes", it.closes).put("open", it.open).put("again", it.again?.json()) })).put("go", go).put("after", after).put("soft", soft).put("own", own).put("quiet", quiet).put("rang", JSONArray(rang))

    companion object {
        fun of(o: JSONObject) = Ring(
            o.getString("id"), o.getLong("at"), o.getLong("until"), o.getBoolean("exact"), o.text("about"), o.getString("title"), o.text("body"), o.getString("locked"),
            o.getJSONArray("buttons").objects().map { Button(it.getString("key"), it.getString("label"), it.optBoolean("whileLocked"), it.optBoolean("closes"), it.text("open"), it.optJSONObject("again")?.let(Again::of)) }, o.text("go"), o.text("after"), o.optBoolean("soft"), o.optBoolean("own"), o.optBoolean("quiet"), o.optJSONArray("rang")?.let { a -> List(a.length()) { a.getLong(it) } }.orEmpty(),
        )
    }
}

/** Android never changes how a channel sounds once it is there, so the two that ring have new names, and `from` is the one whose place each takes. REST is what it always was. */
enum class Channel(val id: String, val from: String? = null, /** How loud `from` was before anybody touched it. */ private val was: Int = 0) {
    TABLETS("ring-tablets", "exact", 4), TASKS("ring-tasks", "rest", 3), REST("rest");

    /** Android's own numbers: 0 is off, 4 is loud and on top. Whoever had turned the old one down has said how much they want to hear, and that holds for the new one. */
    fun importance(old: Int?) = if (old == null || old >= was) LOUD else old

    companion object {
        const val LOUD = 4
        /** The channel of before that nothing uses any more. */
        const val OLD = "exact"
        /** Which to take away, of those that are there and those in which a notice still stands. */
        fun over(there: Collection<String>, stands: Collection<String>) = there.filter { it == OLD && it !in stands }
        /** A short touch every two seconds, a little longer each time, as long as the tone lasts. */
        val TOUCH = LongArray(58) { n -> val long = minOf(120L + 15 * (n / 2), 450L); if (n % 2 == 1) long else if (n == 0) 0 else 2000 - minOf(120L + 15 * (n / 2 - 1), 450L) }
    }
}

/** A ring that was shown: enough to answer for it after the agenda has moved on. */
data class Shown(val at: Long, val key: String, val go: String?)

/** An answer that was given on a notification: which button, and when. `filed` once the core has it. */
data class Answer(val key: String, val filed: Boolean, val button: String? = null, val at: Long = 0)

/**
 * What is to ring, what has rung, and what was answered. Pure: a time goes in and a new state comes out.
 * It knows nothing about medicines. It knows only that an answer to a ring ends every other ring with the same `about`, and that some rings
 * are silent until a certain button was pressed (`after`). Those come from its next minute on, also while the app stays closed.
 */
data class Rings(val entries: List<Ring> = emptyList(), val shown: Map<String, Shown> = emptyMap(), val answers: Map<String, Answer> = emptyMap(), /** The newest change of each device that these entries know of. */ val seen: Map<String, String> = emptyMap(), /** What was put off here, by its `key`. It stands in the place of every other ring about the same thing. */ val later: Map<String, Ring> = emptyMap()) {
    private val settled get() = answers.values.mapTo(HashSet()) { it.key }

    private fun waiting() = settled.let { done -> entries.filter { it.id !in shown && it.key !in done && awake(it) && it.key !in later } + later.values.filter { it.id !in shown } }
    /** What still waits to be shown, whether its hour has come or not. */
    fun open(now: Long) = waiting().filter { now < it.until }
    /** The ring that lies on the screen in this place. */
    fun up(key: String): Ring? = shown.entries.filter { it.value.key == key }.maxByOrNull { it.value.at }?.let { s -> (entries + later.values).find { it.id == s.key } }
    fun isSettled(r: Ring) = r.key in settled && r.key !in later
    private fun awake(r: Ring) = r.after == null || answers.values.any { it.button != null && r.after == "${it.key}/${it.button}" && r.at > it.at }

    /** What has to be shown now. Late is better than never, until `until`. */
    fun due(now: Long) = waiting().filter { it.at <= now && now < it.until }.sortedBy { it.at }

    /** When to wake up next, for the exact rings or for the rest. */
    fun next(now: Long, exact: Boolean) = waiting().filter { it.exact == exact && it.at > now }.minOfOrNull { it.at }

    /** Rings that may be shown before their hour, with the words for that. Each once, and only while it still waits: whoever shows them says so with `shown`, under the hour they had. A button that asks to be told again when the place is reached makes no sense then. */
    fun early(calls: List<Early>, now: Long): List<Ring> = open(now).associateBy { it.id }.let { open -> calls.distinctBy { it.entry }.mapNotNull { c -> open[c.entry]?.let { r -> r.copy(title = c.title, body = c.body, buttons = r.buttons.filter { b -> entries.none { it.after == "${r.key}/${b.key}" } }) } } }
    fun shown(rings: List<Ring>) = copy(shown = shown + rings.map { it.id to Shown(it.at, it.key, it.go) })

    /** `fact` is the id under which the answer waits in the inbox. A button that only closes the notice answers nothing, so the next ring still comes. */
    fun pressed(fact: String, key: String, closes: Boolean, button: String? = null, now: Long = 0) = if (closes) this else answered(fact, key, button, now)

    /** Put off. `fact` is null where nothing is filed. The new ring is there before the old one is silent, in one and the same state. */
    fun putOff(fact: String?, r: Ring, button: String, now: Long) = (if (fact == null) this else answered(fact, r.key, button, now)).let { it.copy(later = it.later + (r.key to r)) }
    fun answered(fact: String, key: String, button: String? = null, now: Long = 0) = copy(answers = answers + (fact to Answer(key, false, button, now)), later = later - key)
    fun unanswered(fact: String) = copy(answers = answers - fact)

    /** The core has these answers on disk. They go on holding until it has written an agenda that knows of them. */
    fun filed(facts: Collection<String>) = copy(answers = answers.mapValues { (id, a) -> if (id in facts) a.copy(filed = true) else a })

    /**
     * The places on the screen whose ring does not stand any more: undone, deleted, done, or moved to another hour. The core says from when on it knows (`since`)
     * and what is still open though it rings no more (`open`). What rang before that is left alone, and so is a place where a newer ring lies.
     */
    fun withdrawn(by: List<Ring>, open: Collection<String>, since: Long): Set<String> {
        val stands = by.mapTo(HashSet()) { it.id } + open
        return shown.entries.groupBy { it.value.key }.values.map { rings -> rings.maxBy { it.value.at } }
            .filter { (id, s) -> s.at >= since && stands.none { id == it || id.startsWith("$it/") } }.mapTo(HashSet()) { it.value.key }
    }

    /** The core's new agenda. An answer it has not filed yet still holds, or a tablet that was taken would ring again. */
    fun replaced(by: List<Ring>, now: Long, seen: Map<String, String> = emptyMap(), over: Collection<String> = emptyList(), open: Collection<String> = emptyList(), last: Map<String, Long> = emptyMap()): Rings {
        val waits: Map<String, Answer> = answers.filterValues { !it.filed }; val unfiled = waits.values.mapTo(HashSet()) { it.key }
        // What was put off here goes on until the core knows of it. Of a tablet the core hears nothing: that one stands as long as it is still to be taken, and comes no later than the next one allows.
        val stays = later.filter { (key, r) -> key !in over && (key in unfiled || (r.id.startsWith("$key/again@") && key in open)) }
            .mapValues { (key, r) -> last[key]?.let { end -> if (r.at > end) r.copy(at = maxOf(end, now)) else r } ?: r }
        // The core's own ring for that minute may have another name, after a journey to another zone. Shown here already, it is not shown again.
        val same = by.filter { b -> later[b.key]?.let { it.id in shown && it.at == b.at } == true }.associate { it.id to Shown(it.at, it.key, it.go) }
        return Rings(by, shown.filterValues { it.at > now - KEEP } + same, waits, seen, stays)
    }

    /** What becomes of a list beside the one that is here (docs/decisions/248). TAKE: it knows all that this one does. HERE: this one knows all that stands in it. NEITHER: each has read something that the other has not. */
    enum class Next { TAKE, HERE, NEITHER }
    fun beside(theirs: Map<String, String>): Next = when { knows(theirs, seen) -> Next.TAKE; knows(seen, theirs) -> Next.HERE; else -> Next.NEITHER }
    /** What only this device knows of stays, whoever wrote the rest. */
    fun withOwn(by: List<Ring>) = by.filter { !it.own } + entries.filter { it.own }

    fun json(): String = JSONObject()
        .put("entries", JSONArray(entries.map { it.json() }))
        .put("shown", JSONObject(shown.mapValues { (_, s) -> JSONObject().put("at", s.at).put("key", s.key).put("go", s.go) }))
        .put("answers", JSONObject(answers.mapValues { (_, a) -> JSONObject().put("key", a.key).put("filed", a.filed).put("button", a.button).put("at", a.at) })).put("seen", JSONObject(seen)).put("later", JSONObject(later.mapValues { (_, r) -> r.json() })).toString()

    companion object {
        /** What rings like an alarm before what only has the short sound, and otherwise as they were. */
        fun loudFirst(due: List<Ring>) = due.sortedBy { it.channel == Channel.REST }
        private const val KEEP = 3 * 86_400_000L
        /** Is this one (`mine`, its minute) still to be heard, when somebody answers or swipes away the one of `theirs`? It came later than that one, and has rung for less than three seconds. What rang beside it at the same minute goes quiet. */
        fun unheard(mine: Long, theirs: Long?, age: Long) = theirs != null && mine > theirs + 1000 && age < 3000
        /**
         * Its tone was cut off before its minute was over, by the sound of another app, and it begins anew. Not while the screen is lit: somebody may be reading it, and Android makes a notice quiet by itself for whoever opens the list. Once the screen is dark again it rings.
         * `since`: it was shown last, and Android needs a moment to begin. `first`: it was shown first. After fifty seconds the tone is as good as over, so nothing rings for two minutes. Six times at most: where Android plays nothing, for a reason that we do not know, nobody is shaken on and on.
         */
        fun beginsAgain(heard: Boolean, may: Boolean, lit: Boolean, since: Long, first: Long, tries: Int) = !heard && may && !lit && since >= 3000 && first < 50_000 && tries < 6

        fun of(text: String): Rings = JSONObject(text).let { o ->
            Rings(
                entries(o.getJSONArray("entries")),
                o.getJSONObject("shown").map { Shown(it.getLong("at"), it.getString("key"), it.text("go")) },
                o.getJSONObject("answers").map { Answer(it.getString("key"), it.getBoolean("filed"), it.text("button"), it.optLong("at")) },
                o.optJSONObject("seen")?.texts().orEmpty(), o.optJSONObject("later")?.map(Ring::of).orEmpty(),
            )
        }
        fun entries(a: JSONArray) = a.objects().map(Ring::of)
        /** Every change that `less` names is in `more` too. A device's stamps grow, and in the order of their letters. */
        private fun knows(more: Map<String, String>, less: Map<String, String>) = less.all { (device, at) -> (more[device] ?: "") >= at }
    }
}

/** A text that may be missing. Android's own `optString` turns a missing one into the word "null". */
fun JSONObject.text(name: String): String? = if (isNull(name)) null else getString(name)
fun JSONObject.long(name: String): Long? = if (isNull(name)) null else getLong(name)
fun JSONObject.longs(): Map<String, Long> = keys().asSequence().associateWith { getLong(it) }
fun JSONArray.objects() = List(length()) { getJSONObject(it) }
fun JSONObject.texts(): Map<String, String> = keys().asSequence().associateWith { getString(it) }
fun JSONArray.strings() = List(length()) { getString(it) }
private fun <T> JSONObject.map(read: (JSONObject) -> T): Map<String, T> = keys().asSequence().associateWith { read(getJSONObject(it)) }
