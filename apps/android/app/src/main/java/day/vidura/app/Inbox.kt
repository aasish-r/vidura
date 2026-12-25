package day.vidura.app

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.security.KeyFactory
import java.security.MessageDigest
import java.security.PublicKey
import java.security.spec.X509EncodedKeySpec
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.concurrent.thread

/**
 * Facts on their way to the records. Kotlin only adds; the core empties it. Each fact is a file, locked so that adding works on a locked
 * phone and reading does not. It lives in the part of the storage that is there before the first unlock after a restart, because "Taken"
 * may be pressed then.
 */
object Inbox {
    /** Told when something was added, while the app is open. */
    @Volatile var added: (() -> Unit)? = null

    private const val PART = 1 shl 20
    private fun dir(ctx: Context) = File(ctx.createDeviceProtectedStorageContext().filesDir, "inbox")
    /**
     * What stands before the last @ is the fact's place, and a newer one for the same place replaces the older. The last: a tablet has an @ in its own key.
     * A hash, because a key may be longer than the name of a file.
     */
    private fun name(id: String) = MessageDigest.getInstance("SHA-256").digest(id.substringBeforeLast('@').toByteArray()).hex()
    /** How the versions until December 2026 called it. A file of theirs may still lie here after an update. */
    private fun nameBefore(id: String) = id.substringBefore('@').toByteArray().hex()
    private fun ByteArray.hex() = joinToString("") { "%02x".format(it) }

    /** Called when the app opens, so that the lock is there before it is needed on a locked phone. */
    @Synchronized
    fun prepare(ctx: Context): PublicKey = Locks.inboxLock().also { key -> File(dir(ctx), LOCK).let { if (!it.exists() || !it.readBytes().contentEquals(key.encoded)) it.writeWhole(key.encoded) } }
    private fun lock(ctx: Context): PublicKey = File(dir(ctx), LOCK).takeIf(File::exists)?.let { KeyFactory.getInstance("RSA").generatePublic(X509EncodedKeySpec(it.readBytes())) } ?: prepare(ctx)
    private const val LOCK = "lock"

    private fun close(ctx: Context, plain: ByteArray, name: String) = lock(ctx).let { key -> Envelope.close(plain, name) { Locks.wrapForInbox(key, it) } }
    private fun open(file: File) = Envelope.open(file.readBytes(), file.name, Locks::unwrapFromInbox)

    /** On the disk when this returns. */
    @Synchronized
    fun add(ctx: Context, fact: JSONObject) {
        val name = name(fact.getString("id")) + FACT
        File(dir(ctx), name).writeWhole(close(ctx, fact.toString().toByteArray(), name))
        added?.invoke()
    }
    fun fact(source: String, kind: String, body: JSONObject, id: String = "$source:${UUID.randomUUID()}", at: Long = System.currentTimeMillis()): JSONObject =
        JSONObject().put("id", id).put("at", at).put("source", source).put("kind", kind).put("body", body)

    /** A file that is being copied. `over`: it took too long, and nothing more of it may be written. */
    private class Share(val id: String) { var over = false; var kept = false; @Volatile var stream: InputStream? = null }
    private val sharing = AtomicBoolean()
    private const val WAIT = 60_000L

    /**
     * A file from another app, in parts, so that it is never in memory whole. Its fact comes last: without it the parts are nothing.
     * The other app decides how fast it comes and whether it ever ends, already when it is asked for the name. So none of that happens while the inbox is held:
     * a "Taken" that is pressed meanwhile is put away at once. One file at a time, and `wait` milliseconds for all of it.
     * false: larger than allowed, too slow, broken off, or another one is still coming. Then nothing of it is left.
     */
    fun addFile(ctx: Context, type: String, most: Long, wait: Long = WAIT, open: () -> Pair<String, InputStream>): Boolean {
        if (!sharing.compareAndSet(false, true)) return false
        val share = Share("share:${UUID.randomUUID()}")
        try {
            // A thread of its own: nothing can call back one that waits for another app. If that app never answers, only this thread goes on waiting.
            thread(isDaemon = true, name = "share") { runCatching { copy(ctx, share, type, most, open) } }.join(wait)
            return synchronized(share) { if (!share.kept) { share.over = true; clear(ctx, name(share.id)) }; share.kept }
        } finally { sharing.set(false); runCatching { share.stream?.close() } }
    }
    private fun copy(ctx: Context, share: Share, type: String, most: Long, open: () -> Pair<String, InputStream>) {
        val (fileName, from) = open(); share.stream = from
        from.use {
            var size = 0L; var part = 0
            while (!share.over) {
                val bytes = from.next(); val end = bytes.isEmpty() && part > 0
                size += bytes.size; if (size > most) return
                // Held while one part is written, and never while the other app is waited for.
                synchronized(share) {
                    if (share.over) return
                    if (end) { add(ctx, fact("share", "file", JSONObject().put("name", fileName).put("type", type).put("size", size), share.id)); share.kept = true; return }
                    "${name(share.id)}.$part".let { File(dir(ctx), it).writeWhole(close(ctx, bytes, it)) }
                }
                part++
            }
        }
    }
    private fun InputStream.next(): ByteArray { val b = ByteArray(PART); var n = 0; while (n < PART) { val r = read(b, n, PART - n); if (r < 0) break; n += r }; return b.copyOf(n) }
    /** One part of a shared file, and whether there are more. */
    @Synchronized
    fun part(ctx: Context, id: String, n: Int): Pair<ByteArray?, Boolean> {
        val name = listOf(name(id), nameBefore(id)).firstOrNull { File(dir(ctx), "$it.$n").exists() } ?: return null to false
        return open(File(dir(ctx), "$name.$n")) to File(dir(ctx), "$name.${n + 1}").exists()
    }

    @Synchronized
    fun count(ctx: Context) = facts(ctx).size
    private fun facts(ctx: Context) = dir(ctx).listFiles { f -> f.name.endsWith(FACT) }.orEmpty()

    /** Oldest first. One that cannot be read stays where it is and does not hold up the others. */
    @Synchronized
    fun take(ctx: Context): List<JSONObject> = read(ctx).map { it.second }.sortedBy { it.getLong("at") }
    private fun read(ctx: Context) = facts(ctx).mapNotNull { f -> runCatching { f to JSONObject(String(open(f))) }.getOrNull() }

    /** The core has these on disk. A fact that was replaced meanwhile has another id and stays. What goes is the file it was read from, whatever it is called. */
    @Synchronized
    fun done(ctx: Context, ids: Set<String>) { for ((file, f) in read(ctx)) if (f.getString("id") in ids) clear(ctx, file.name.removeSuffix(FACT)) }
    private fun clear(ctx: Context, name: String) { dir(ctx).listFiles { f -> f.name.substringBefore('.') == name }?.forEach { it.delete() } }
    private const val FACT = ".fact"
}
