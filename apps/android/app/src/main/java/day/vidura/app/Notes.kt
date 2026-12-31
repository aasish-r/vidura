package day.vidura.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * What the bell did, for whoever asks why a reminder did not come: it rang, it could not be shown, a button was pressed, the phone was switched on. The minute, the kind and the
 * name of the ring, which is an id. No word of any reminder. The page asks for it only when somebody says that something went wrong (packages/engine/src/diary.ts). Fourteen days, and never more than `MOST` lines.
 */
data class Notes(val all: List<Note> = emptyList()) {
    data class Note(val at: Long, val kind: String, val id: String? = null, val why: String? = null)

    /** `at` in milliseconds. */
    fun with(at: Long, kind: String, id: String? = null, why: String? = null) = Notes((all + Note(at / MINUTE, kind, id, why)).filter { it.at >= at / MINUTE - KEPT }.takeLast(MOST))
    /** Rings whose hour came while notifications were off. It is looked at whenever anything wakes us, and each is noted once. */
    fun shut(at: Long, due: List<Ring>) = due.filter { r -> r.about != null && all.none { it.kind == "shut" && it.id == r.about && it.at >= r.at / MINUTE } }.fold(this) { n, r -> n.with(at, "shut", r.about) }
    fun rang(at: Long, due: List<Ring>) = due.filter { it.about != null }.fold(this) { n, r -> n.with(at, "rang", r.about) }

    fun json(): String = JSONArray(all.map { JSONObject().put("at", it.at).put("is", it.kind).put("id", it.id).put("why", it.why) }).toString()

    companion object {
        const val MOST = 300
        private const val MINUTE = 60_000L
        private const val KEPT = 14 * 1440L
        fun of(text: String) = Notes(JSONArray(text).objects().map { Note(it.getLong("at"), it.getString("is"), it.text("id"), it.text("why")) })

        private fun file(ctx: Context) = File(ctx.createDeviceProtectedStorageContext().filesDir, "notes")
        fun read(ctx: Context): Notes = runCatching { of(String(Locks.unlock(Locks.Name.AGENDA, file(ctx).readBytes()))) }.getOrDefault(Notes())
        /** Always after what it tells of. Whatever goes wrong here goes wrong in silence: nothing that rings waits for it. */
        @Synchronized
        fun add(ctx: Context, more: Notes.() -> Notes) { runCatching { val was = read(ctx); val now = was.more(); if (now != was) file(ctx).writeWhole(Locks.lock(Locks.Name.AGENDA, now.json().toByteArray())) } }
    }
}
