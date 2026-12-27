package day.vidura.app

import org.json.JSONArray
import org.json.JSONObject

/** A circle on the ground, as the core wrote it. `lat` and `lon` in hundred-thousandths of a degree. See `Circle` in packages/phone/src/index.ts. */
data class Circle(val id: String, val lat: Long, val lon: Long, val metres: Int)
/** What may bring the ring `entry` forward, with these words. The hour of that ring stands whatever becomes of the circle. */
data class Early(val entry: String, val circle: String, val on: String, val from: Long, val title: String, val body: String)
/** All that is known about a place: is somebody there, and what is not settled yet. No list and no history. It goes with the circle. */
data class Seen(val inside: Boolean? = null, val turning: Turning? = null) { data class Turning(val inside: Boolean, val at: Long) }

/**
 * Which ring a place brings forward, and when (docs/decisions/171). Pure, as `Rings` is: a time and a sign go in, a new state comes out.
 * It rings nothing itself. It names rings that `Bell` then shows early, once and under their own id, if they still wait. `Rings` never hears of a place.
 * The same cases are played by packages/engine/test/made-up-phone.ts: near.json holds what both have to answer.
 */
data class Near(
    val circles: List<Circle> = emptyList(), val early: List<Early> = emptyList(), val seen: Map<String, Seen> = emptyMap(),
    /** Rings that were called early. Their "Still when I am back" is for the hour, so no circle waits for that button. */
    val called: Set<String> = emptySet(),
    /** What Android calls each circle: a word made by chance, so that nothing of ours is handed over with the position. */
    val handles: Map<String, String> = emptyMap(),
) {
    data class Step(val near: Near, val call: List<Early> = emptyList())

    /** The circles that something still needs: a ring that waits, or a notice with the button that would make one wait. */
    fun needed(rings: Rings, now: Long): List<Circle> {
        val open = rings.open(now).mapTo(HashSet()) { it.id }
        val asks = rings.entries.filter { it.id in rings.shown && it.id !in called && now < it.until && !rings.isSettled(it) }.flatMapTo(HashSet()) { e -> e.buttons.map { "${e.key}/${it.key}" } }
        for (e in rings.entries) if (e.after in asks && e.id !in rings.shown) open += e.id
        return circles.filter { c -> early.any { it.circle == c.id && it.entry in open } }
    }
    /** The places of which nobody has said yet whether they are there. */
    fun unknown(rings: Rings, now: Long): List<Circle> = needed(rings, now).filter { seen[it.id]?.inside == null }
    /** The phone has just looked, and they are elsewhere. That counts at once, also when Google's service has said "inside" meanwhile: for a new circle it may answer from a position minutes old. */
    fun isOut(of: List<Circle>) = copy(seen = seen + of.associate { it.id to Seen(false) })
    /** What no circle stands for any more is not known any more. */
    fun tidy(rings: Rings, now: Long): Near = needed(rings, now).mapTo(HashSet()) { it.id }.let { on ->
        copy(seen = seen.filterKeys(on::contains), handles = handles.filterKeys(on::contains), called = called.filterTo(HashSet()) { id -> rings.entries.any { it.id == id } })
    }

    /** The core's new list, whole. */
    fun replaced(circles: List<Circle>, early: List<Early>, rings: Rings, now: Long): Near {
        // A place that was learned anew lies elsewhere: what was known of the old spot says nothing about it.
        val same = circles.filterTo(HashSet()) { it in this.circles }.mapTo(HashSet()) { it.id }
        return copy(circles = circles, early = early, seen = seen.filterKeys(same::contains), handles = handles.filterKeys(same::contains)).tidy(rings, now)
    }

    /** Somebody is inside a circle or outside, says Android. */
    fun sign(circle: String, inside: Boolean, rings: Rings, now: Long): Step {
        if (needed(rings, now).none { it.id == circle }) return Step(tidy(rings, now))
        val first = tidy(rings, now).settled(rings, now); val near = first.near; val x = near.seen[circle] ?: Seen()
        fun with(s: Seen) = near.copy(seen = near.seen + (circle to s))
        return when {
            // The first look only says where they are. It rings nothing that waits for a coming or a going.
            x.inside == null -> with(Seen(inside)).run { if (inside) turned(circle, crossed = false, rings, now, first.call) else Step(this, first.call) }
            x.inside == inside -> Step(with(Seen(inside)), first.call)
            else -> Step(with(x.copy(turning = x.turning ?: Seen.Turning(inside, now))), first.call)
        }
    }

    /** What has lasted long enough counts now. Also for "when I am home after eight", at eight. */
    fun settled(rings: Rings, now: Long): Step {
        var step = Step(this)
        for (id in seen.keys) {
            val t = step.near.seen.getValue(id).turning
            if (t != null && now - t.at >= (if (t.inside) STAY else AWAY)) step = step.near.copy(seen = step.near.seen + (id to Seen(t.inside))).turned(id, crossed = true, rings, now, step.call)
            if (step.near.seen.getValue(id).inside == true) step = step.near.there(id, rings, now, step.call)
        }
        return step
    }

    /** `crossed`: they were elsewhere before. */
    private fun turned(circle: String, crossed: Boolean, rings: Rings, now: Long, call: List<Early>): Step {
        val inside = seen.getValue(circle).inside == true; val step = if (inside) there(circle, rings, now, call) else Step(this, call)
        return if (crossed) step.near.forward(circle, if (inside) "come" else "go", rings, now, step.call) else step
    }
    private fun there(circle: String, rings: Rings, now: Long, call: List<Early>) = forward(circle, "there", rings, now, call)
    private fun forward(circle: String, on: String, rings: Rings, now: Long, call: List<Early>): Step {
        val open = rings.open(now).mapTo(HashSet()) { it.id }; val more = early.filter { it.circle == circle && it.on == on && now >= it.from && it.entry in open && it.entry !in called }
        return Step(copy(called = called + more.map { it.entry }), call + more)
    }

    /** When to look again: something is not settled, or somebody is there already and its time comes. The hours have alarms of their own. */
    fun next(rings: Rings, now: Long): Long? {
        val open = rings.open(now).mapTo(HashSet()) { it.id }
        return (seen.values.mapNotNull { it.turning?.let { t -> t.at + if (t.inside) STAY else AWAY } } +
            seen.filterValues { it.inside == true }.keys.flatMap { id -> early.filter { it.circle == id && it.on == "there" && it.entry in open }.map { it.from } }).filter { it > now }.minOrNull()
    }
    /** The phone was off. Somebody may have come and gone meanwhile, so what was half settled is not. */
    fun restarted() = copy(seen = seen.mapValues { it.value.copy(turning = null) })
    /** Android has no circle of ours any more, or takes none just now, as in the first minutes after a restart. Who was out is still out: when the circle stands again, coming in counts. */
    fun refused() = restarted().copy(handles = emptyMap())
    /** The leave is gone. Nothing is known any more, and the hours stand. */
    fun blind() = copy(seen = emptyMap(), handles = emptyMap())

    fun json(): String = JSONObject().put("circles", JSONArray(circles.map { JSONObject().put("id", it.id).put("lat", it.lat).put("lon", it.lon).put("metres", it.metres) }))
        .put("early", JSONArray(early.map { JSONObject().put("entry", it.entry).put("circle", it.circle).put("on", it.on).put("from", it.from).put("title", it.title).put("body", it.body) }))
        .put("seen", JSONObject(seen.mapValues { (_, s) -> JSONObject().put("inside", s.inside).put("to", s.turning?.inside).put("at", s.turning?.at) }))
        .put("called", JSONArray(called)).put("handles", JSONObject(handles)).toString()

    companion object {
        /** Inside for so long before it counts, so that passing by is not coming home. Outside for so long, so that a position that jumps is not leaving. */
        const val STAY = 2 * 60_000L
        const val AWAY = 5 * 60_000L
        /** Out for sure, however wrong the position may be. At the edge nothing is said, and the circle finds out. */
        fun isOut(away: Float, circle: Circle, wrongBy: Float) = away > circle.metres + wrongBy

        fun of(text: String): Near = JSONObject(text).let { o ->
            val seen = o.getJSONObject("seen"); val handles = o.getJSONObject("handles")
            Near(circles(o), early(o), seen.keys().asSequence().associateWith { k -> seen.getJSONObject(k).let { s -> Seen(if (s.has("inside")) s.getBoolean("inside") else null, if (s.has("at")) Seen.Turning(s.getBoolean("to"), s.getLong("at")) else null) } },
                o.getJSONArray("called").strings().toSet(), handles.keys().asSequence().associateWith { handles.getString(it) })
        }
        fun circles(o: JSONObject) = o.getJSONArray("circles").objects().map { Circle(it.getString("id"), it.getLong("lat"), it.getLong("lon"), it.getInt("metres")) }
        fun early(o: JSONObject) = o.getJSONArray("early").objects().map { Early(it.getString("entry"), it.getString("circle"), it.getString("on"), it.getLong("from"), it.getString("title"), it.getString("body")) }
    }
}
