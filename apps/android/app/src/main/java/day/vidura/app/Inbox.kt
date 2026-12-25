package day.vidura.app

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.security.KeyFactory
import java.security.PublicKey
import java.security.spec.X509EncodedKeySpec
import java.util.UUID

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
    /** What stands before the @ is the fact's place. A newer one for the same place replaces the older. */
    private fun name(id: String) = id.substringBefore('@').toByteArray().joinToString("") { "%02x".format(it) }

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

    /** A file from another app, in parts, so that it is never in memory whole. Its fact comes last: without it the parts are nothing. false: it is larger than allowed. */
    @Synchronized
    fun addFile(ctx: Context, from: InputStream, fileName: String, type: String, most: Long): Boolean {
        val id = "share:${UUID.randomUUID()}"; var size = 0L; var part = 0
        while (true) {
            val bytes = from.next(); if (bytes.isEmpty() && part > 0) break
            size += bytes.size; if (size > most) { clear(ctx, id); return false }
            "${name(id)}.$part".let { File(dir(ctx), it).writeWhole(close(ctx, bytes, it)) }
            part++
        }
        add(ctx, fact("share", "file", JSONObject().put("name", fileName).put("type", type).put("size", size), id)); return true
    }
    private fun InputStream.next(): ByteArray { val b = ByteArray(PART); var n = 0; while (n < PART) { val r = read(b, n, PART - n); if (r < 0) break; n += r }; return b.copyOf(n) }
    /** One part of a shared file, and whether there are more. */
    @Synchronized
    fun part(ctx: Context, id: String, n: Int): Pair<ByteArray?, Boolean> = File(dir(ctx), "${name(id)}.$n").let { if (it.exists()) open(it) else null } to File(dir(ctx), "${name(id)}.${n + 1}").exists()

    @Synchronized
    fun count(ctx: Context) = facts(ctx).size
    private fun facts(ctx: Context) = dir(ctx).listFiles { f -> f.name.endsWith(FACT) }.orEmpty()

    /** Oldest first. One that cannot be read stays where it is and does not hold up the others. */
    @Synchronized
    fun take(ctx: Context): List<JSONObject> = facts(ctx).mapNotNull { f -> runCatching { JSONObject(String(open(f))) }.getOrNull() }.sortedBy { it.getLong("at") }

    /** The core has these on disk. A fact that was replaced meanwhile has another id and stays. */
    @Synchronized
    fun done(ctx: Context, ids: Set<String>) { for (f in take(ctx)) if (f.getString("id") in ids) clear(ctx, f.getString("id")) }
    private fun clear(ctx: Context, id: String) { val name = name(id); dir(ctx).listFiles { f -> f.name.substringBefore('.') == name }?.forEach { it.delete() } }
    private const val FACT = ".fact"
}
