package day.vidura.app

import org.json.JSONArray
import org.json.JSONObject

/** A focus that runs, exactly as the core wrote it. See `Focusing` in packages/phone/src/index.ts. All words are ready. */
data class Focusing(
    val id: String, val from: Long, val until: Long?, val last: Long, val apps: List<App>, val about: String, val left: String,
    val why: List<Why>, val own: String, val back: String, val running: String, val locked: String, val done: String,
) {
    data class App(val id: String, val name: String, val ask: String, val open: String, val free: String)
    /** `needs`: with this answer the app is not asked about again until the focus ends. */
    data class Why(val key: String, val label: String, val needs: Boolean = false)

    /** What stands over the question. Without an end no minutes are shown, because nobody knows them. */
    fun head(now: Long) = if (until == null || until <= now) about else "$about, ${left.replace("{n}", "${(until - now + 59_999) / 60_000}")}"

    fun json(): JSONObject = JSONObject().put("id", id).put("from", from).put("until", until).put("last", last).put("about", about).put("left", left).put("own", own).put("back", back).put("running", running).put("locked", locked).put("done", done)
        .put("apps", JSONArray(apps.map { JSONObject().put("id", it.id).put("name", it.name).put("ask", it.ask).put("open", it.open).put("free", it.free) }))
        .put("why", JSONArray(why.map { JSONObject().put("key", it.key).put("label", it.label).put("needs", it.needs) }))

    companion object {
        fun of(o: JSONObject) = Focusing(
            o.getString("id"), o.getLong("from"), if (o.isNull("until")) null else o.getLong("until"), o.getLong("last"),
            o.getJSONArray("apps").objects().map { App(it.getString("id"), it.getString("name"), it.getString("ask"), it.getString("open"), it.getString("free")) }, o.getString("about"), o.getString("left"),
            o.getJSONArray("why").objects().map { Why(it.getString("key"), it.getString("label"), it.optBoolean("needs")) }, o.getString("own"), o.getString("back"), o.getString("running"), o.getString("locked"), o.getString("done"),
        )
    }
}

/** Something that Android says of the screen: an app came to the front, or, without one, the screen went dark. */
data class Sign(val at: Long, val app: String?)

/**
 * When to ask "What pulled you here?", and when to be quiet. Pure: signs and a time go in, a new state comes out.
 * It never holds anybody up. Whatever it does not know, it does not ask about.
 */
data class Pull(val focus: Focusing, val quiet: Map<String, Long> = emptyMap(), val front: String? = null) {
    fun over(now: Long) = now >= focus.last

    /** The signs of the last moments, as often as you like: Android hands some over late, and only the newest one counts. No sign at all is no news. */
    fun heard(signs: List<Sign>): Pull = signs.maxByOrNull { it.at }?.let { copy(front = it.app) } ?: this

    /** The app in front, if it is one to ask about now. */
    fun asks(now: Long): Focusing.App? = if (over(now)) null else focus.apps.firstOrNull { it.id == front && now >= (quiet[it.id] ?: 0) }

    /** What was answered. Going back leaves a moment for the app to go away, or it would be asked about while it does. Leaving without a word is no answer and keeps nothing quiet. */
    fun answered(app: String, then: String?, why: String?, now: Long): Pull {
        val needs = focus.why.any { it.key == why && it.needs }
        val until = when { then == OPEN && needs -> focus.last; then == OPEN -> now + OPENS; then == BACK -> now + LEAVES; else -> return this }
        return copy(quiet = quiet + (app to until))
    }

    /** The whole minutes that went to the apps they are asked about, up to now or to its end. What was needed for this is no time away. */
    fun away(signs: List<Sign>, now: Long): Long {
        val to = minOf(now, focus.last); val all = signs.filter { it.at in focus.from..to }.sortedBy { it.at }; val out = focus.apps.map { it.id }.filterTo(HashSet()) { quiet[it] != focus.last }
        return all.indices.filter { all[it].app in out }.sumOf { (all.getOrNull(it + 1)?.at ?: to) - all[it].at }.let { (it + 30_000) / 60_000 }
    }

    /** The core's newest word on it. The same focus keeps what was answered in it, also when its end has moved: what was needed for all of it is needed for the rest. Another one begins afresh. */
    fun replaced(by: Focusing): Pull = if (by.id != focus.id) Pull(by, front = front) else copy(focus = by, quiet = quiet.mapValues { (_, until) -> if (until == focus.last) by.last else until })

    fun json(): String = JSONObject().put("focus", focus.json()).put("quiet", JSONObject(quiet)).toString()

    companion object {
        const val BACK = "back"
        const val OPEN = "open"
        const val OPENS = 5 * 60_000L
        const val LEAVES = 8_000L
        /** What came to the front before a restart is not known any more, and is not guessed. */
        fun of(text: String): Pull = JSONObject(text).let { o -> val q = o.getJSONObject("quiet"); Pull(Focusing.of(o.getJSONObject("focus")), q.keys().asSequence().associateWith(q::getLong)) }

        /** What goes to the records, once for each question. Own words stay as they were written, but for the space around them. */
        fun fact(focus: String, app: String, why: String?, own: String?, then: String?): JSONObject =
            JSONObject().put("focus", focus).put("app", app).put("why", why).put("own", own?.trim()?.ifEmpty { null }?.take(MOST)).put("then", then)
        private const val MOST = 500
    }
}
