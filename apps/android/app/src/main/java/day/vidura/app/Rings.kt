package day.vidura.app

import org.json.JSONArray
import org.json.JSONObject

/** One entry of the agenda, exactly as the core wrote it. See `Entry` in packages/phone/src/index.ts. */
data class Ring(
    val id: String, val at: Long, val until: Long, val exact: Boolean, val about: String?,
    val title: String, val body: String?, val locked: String, val buttons: List<Button>, val go: String?, val after: String? = null, val soft: Boolean = false, val own: Boolean = false, val quiet: Boolean = false,
) {
    /** `open`: what it says on an open phone, where it may name whose tablet it is. `label` is for everybody to see. */
    data class Button(val key: String, val label: String, val whileLocked: Boolean, val closes: Boolean = false, val open: String? = null)

    /** The buttons, each with what it says there. On a locked phone only those that may be pressed there, and never with a name. */
    fun buttons(toLocked: Boolean): List<Pair<Button, String>> = if (toLocked) buttons.filter { it.whileLocked }.map { it to it.label } else buttons.map { it to (it.open ?: it.label) }

    /** What an answer settles: everything about the same thing, or this ring alone. Also its place on the screen, so a second ring takes the place of the first. */
    val key get() = about ?: "#$id"

    /** What the notice says. For a locked phone it is `locked` and nothing beside it: `title` and `body` are the person's own words. */
    fun says(toLocked: Boolean) = if (toLocked) Words(locked) else Words(title, body ?: locked.takeIf { it != title })
    data class Words(val title: String, val text: String? = null)

    /** Where Android keeps how it sounds. Every hour that the person gave rings like an alarm (docs/decisions/253), a medicine and a thing on the list each with a setting of its own. What may drift, and a question that only waits, has the phone's short sound. */
    val channel get() = if (!exact || quiet) Channel.REST else if (soft) Channel.TASKS else Channel.TABLETS

    fun json(): JSONObject = JSONObject().put("id", id).put("at", at).put("until", until).put("exact", exact).put("about", about).put("title", title).put("body", body)
        .put("locked", locked).put("buttons", JSONArray(buttons.map { JSONObject().put("key", it.key).put("label", it.label).put("whileLocked", it.whileLocked).put("closes", it.closes).put("open", it.open) })).put("go", go).put("after", after).put("soft", soft).put("own", own).put("quiet", quiet)

    companion object {
        fun of(o: JSONObject) = Ring(
            o.getString("id"), o.getLong("at"), o.getLong("until"), o.getBoolean("exact"), o.text("about"), o.getString("title"), o.text("body"), o.getString("locked"),
            o.getJSONArray("buttons").objects().map { Button(it.getString("key"), it.getString("label"), it.optBoolean("whileLocked"), it.optBoolean("closes"), it.text("open")) }, o.text("go"), o.text("after"), o.optBoolean("soft"), o.optBoolean("own"), o.optBoolean("quiet"),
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
data class Rings(val entries: List<Ring> = emptyList(), val shown: Map<String, Shown> = emptyMap(), val answers: Map<String, Answer> = emptyMap(), /** The newest change of each device that these entries know of. */ val seen: Map<String, String> = emptyMap()) {
    private val settled get() = answers.values.mapTo(HashSet()) { it.key }

    private fun waiting() = settled.let { done -> entries.filter { it.id !in shown && it.key !in done && awake(it) } }
    /** What still waits to be shown, whether its hour has come or not. */
    fun open(now: Long) = waiting().filter { now < it.until }
    fun isSettled(r: Ring) = r.key in settled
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
    fun answered(fact: String, key: String, button: String? = null, now: Long = 0) = copy(answers = answers + (fact to Answer(key, false, button, now)))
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
    fun replaced(by: List<Ring>, now: Long, seen: Map<String, String> = emptyMap()) = Rings(
        by, shown.filterValues { it.at > now - KEEP }, answers.filterValues { !it.filed }, seen,
    )

    /** What becomes of a list beside the one that is here (docs/decisions/248). TAKE: it knows all that this one does. HERE: this one knows all that stands in it. NEITHER: each has read something that the other has not. */
    enum class Next { TAKE, HERE, NEITHER }
    fun beside(theirs: Map<String, String>): Next = when { knows(theirs, seen) -> Next.TAKE; knows(seen, theirs) -> Next.HERE; else -> Next.NEITHER }
    /** What only this device knows of stays, whoever wrote the rest. */
    fun withOwn(by: List<Ring>) = by.filter { !it.own } + entries.filter { it.own }

    fun json(): String = JSONObject()
        .put("entries", JSONArray(entries.map { it.json() }))
        .put("shown", JSONObject(shown.mapValues { (_, s) -> JSONObject().put("at", s.at).put("key", s.key).put("go", s.go) }))
        .put("answers", JSONObject(answers.mapValues { (_, a) -> JSONObject().put("key", a.key).put("filed", a.filed).put("button", a.button).put("at", a.at) })).put("seen", JSONObject(seen)).toString()

    companion object {
        /** What rings like an alarm before what only has the short sound, and otherwise as they were. */
        fun loudFirst(due: List<Ring>) = due.sortedBy { it.channel == Channel.REST }
        private const val KEEP = 3 * 86_400_000L

        fun of(text: String): Rings = JSONObject(text).let { o ->
            Rings(
                entries(o.getJSONArray("entries")),
                o.getJSONObject("shown").map { Shown(it.getLong("at"), it.getString("key"), it.text("go")) },
                o.getJSONObject("answers").map { Answer(it.getString("key"), it.getBoolean("filed"), it.text("button"), it.optLong("at")) },
                o.optJSONObject("seen")?.texts().orEmpty(),
            )
        }
        fun entries(a: JSONArray) = a.objects().map(Ring::of)
        /** Every change that `less` names is in `more` too. A device's stamps grow, and in the order of their letters. */
        private fun knows(more: Map<String, String>, less: Map<String, String>) = less.all { (device, at) -> (more[device] ?: "") >= at }
    }
}

/** A text that may be missing. Android's own `optString` turns a missing one into the word "null". */
fun JSONObject.text(name: String): String? = if (isNull(name)) null else getString(name)
fun JSONArray.objects() = List(length()) { getJSONObject(it) }
fun JSONObject.texts(): Map<String, String> = keys().asSequence().associateWith { getString(it) }
fun JSONArray.strings() = List(length()) { getString(it) }
private fun <T> JSONObject.map(read: (JSONObject) -> T): Map<String, T> = keys().asSequence().associateWith { read(getJSONObject(it)) }
