package day.vidura.app

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.Base64
import java.util.zip.Inflater

/** One look at one group: what the server has after the last row, and whether this person was asked by name in it. No Android in here, so it is tried on any machine. */
object Look {
    const val OURS = "https://${BuildConfig.HOST}"
    private const val MOST = 200_000
    private const val UNPACKED = 4_000_000

    /** What came of it. `group`: as it is to be kept. `rings`: they were asked for something that they had not been asked for before. */
    class Seen(val group: JSONObject, val rings: Boolean)
    /** Our server does not know this token any more: they left, somebody took them out, or it is too old. The app has to be opened before this group is looked at again. */
    class Shut : Exception()

    /** null: this group is not to be looked at any more. A look that failed changes nothing, and the next one asks the same. */
    fun at(g: JSONObject, ask: Asks, open: (JSONObject, JSONArray) -> List<String>?, asked: (String, List<String>, List<String>) -> List<String>?): Seen? {
        val same = Seen(g, false)
        val said = try { ask.pull(g.getString("token"), g.getLong("after")) } catch (_: Shut) { return null } catch (_: Exception) { return same }
        fun upTo(n: Long, now: List<String>) = JSONObject(g.toString()).put("after", maxOf(n, g.getLong("after"))).put("asked", JSONArray(now))
        val was = g.getJSONArray("asked").strings()
        // Folded together by another device meanwhile. That is read by the app; what comes after it is read here.
        (said["snap"] as? Map<*, *>)?.let { return Seen(upTo(it["upto"] as? Long ?: return same, was), false) }
        val rows = (said["rows"] as? List<*>)?.map { it as? Map<*, *> ?: return same } ?: return same
        if (rows.isEmpty()) return same
        val list = JSONArray(rows.map { JSONObject().put("dev", it["dev"]).put("n", it["n"]).put("box", Base64.getUrlEncoder().withoutPadding().encodeToString(it["box"] as? ByteArray ?: return same)) })
        val last = rows.last()["seq"] as? Long ?: return same
        val now = try {
            val squeezed = open(g, list) ?: return same
            asked(g.getString("who"), squeezed.mapNotNull { b -> inflate(Base64.getUrlDecoder().decode(b))?.let { Base64.getUrlEncoder().withoutPadding().encodeToString(it) } }, was) ?: return same
        } catch (_: Exception) { return same }
        return Seen(upTo(last, now), now.any { it !in was })
    }

    /** Something that may refuse for a moment: three times in about a second, and then the mistake itself. It never becomes "nothing there". */
    fun <T> again(wait: Long = 500, work: () -> T): T { for (i in 1..2) try { return work() } catch (_: Exception) { Thread.sleep(wait) }; return work() }

    /** null: it is more than any box of ours holds, or no such thing. */
    fun inflate(b: ByteArray, most: Int = UNPACKED): ByteArray? {
        val z = Inflater(true); val out = ByteArrayOutputStream(); val part = ByteArray(8192)
        try { z.setInput(b); while (!z.finished()) { val n = z.inflate(part); if (n == 0 && (z.needsInput() || z.needsDictionary())) return null; out.write(part, 0, n); if (out.size() > most) return null }; return out.toByteArray() } catch (_: java.util.zip.DataFormatException) { return null } finally { z.end() }
    }

    /** Our server. The app for tests can be told of another one, on the computer that it is connected to, and only by whoever may write into its folder: it is not in the app that people get. */
    fun ours(ctx: android.content.Context): String = if (!BuildConfig.DEBUG) OURS else java.io.File(ctx.filesDir, "server").takeIf { it.exists() }?.readText()?.trim() ?: OURS

    /** Whoever answers for a group: our server, or in a test somebody invented. */
    fun interface Asks { fun pull(token: String, after: Long): Map<*, *> }
    class Ask(private val at: String, private val wait: Int = 20_000) : Asks {
        override fun pull(token: String, after: Long): Map<*, *> = ask("pull", token, Cbor.pull(after, MOST.toLong()))
        /** What another device left for this phone after that number (237). `got`: the sign that it opened the last one. */
        fun left(token: String, after: Long, got: ByteArray?): Map<*, *> = ask("left", token, Cbor.left(after, got ?: ByteArray(0)))
        private fun ask(call: String, token: String, body: ByteArray): Map<*, *> {
            val c = URL("$at/v1/$call").openConnection() as HttpURLConnection
            try {
                c.requestMethod = "POST"; c.connectTimeout = wait; c.readTimeout = wait; c.useCaches = false; c.doOutput = true
                c.instanceFollowRedirects = false   // the token goes to our own address and to no other
                c.setRequestProperty("Content-Type", "application/cbor"); c.setRequestProperty("Authorization", "Bearer $token")
                c.outputStream.use { it.write(body) }
                if (c.responseCode == 401) throw Shut()
                if (c.responseCode != 200) throw IOException()
                val all = ByteArrayOutputStream(); val part = ByteArray(8192)
                c.inputStream.use { while (true) { val n = it.read(part); if (n < 0) break; all.write(part, 0, n); if (all.size() > 2_000_000) throw IOException() } }
                return Cbor.read(all.toByteArray()) as? Map<*, *> ?: throw IOException()
            } finally { c.disconnect() }
        }
    }
}

/** As much of CBOR as one question and its answer need (packages/sync/src/cbor.ts has all of it). Anything else is refused. */
object Cbor {
    class Bad : IOException()
    fun pull(after: Long, max: Long): ByteArray = ByteArrayOutputStream().apply { head(5, 2); text("after"); head(0, after); text("max"); head(0, max) }.toByteArray()
    fun left(after: Long, got: ByteArray): ByteArray = ByteArrayOutputStream().apply { head(5, 2); text("after"); head(0, after); text("got"); head(2, got.size.toLong()); write(got) }.toByteArray()
    private fun ByteArrayOutputStream.text(s: String) { head(3, s.length.toLong()); write(s.toByteArray()) }
    private fun ByteArrayOutputStream.head(kind: Int, n: Long) {
        val (low, size) = when { n < 24 -> n.toInt() to 0; n < 0x100 -> 24 to 1; n < 0x10000 -> 25 to 2; n < 0x100000000 -> 26 to 4; else -> 27 to 8 }
        write((kind shl 5) or low); for (i in size - 1 downTo 0) write((n shr (8 * i)).toInt() and 255)
    }

    fun read(b: ByteArray): Any? { val r = Reader(b); val v = r.get(0); if (r.at != b.size) throw Bad(); return v }
    private class Reader(private val b: ByteArray) {
        var at = 0; private var left = 100_000
        private fun take(n: Long): Int { if (n < 0 || n > b.size - at) throw Bad(); val was = at; at += n.toInt(); return was }
        fun get(deep: Int): Any? {
            if (deep > 8 || --left < 0) throw Bad()
            val first = b[take(1)].toInt() and 255; val low = first and 31
            if (first shr 5 == 7) return when (first) { 0xf4 -> false; 0xf5 -> true; 0xf6, 0xf7 -> null; else -> throw Bad() }
            val n = if (low < 24) low.toLong() else { val size = when (low) { 24 -> 1; 25 -> 2; 26 -> 4; 27 -> 8; else -> throw Bad() }; val from = take(size.toLong()); (0 until size).fold(0L) { s, i -> (s shl 8) or (b[from + i].toLong() and 255) } }
            if (n < 0) throw Bad()
            return when (first shr 5) {
                0 -> n
                2 -> take(n).let { b.copyOfRange(it, it + n.toInt()) }
                3 -> take(n).let { String(b, it, n.toInt()) }
                4 -> { if (n > left) throw Bad(); List(n.toInt()) { get(deep + 1) } }
                5 -> { if (n > left) throw Bad(); val all = HashMap<String, Any?>(); repeat(n.toInt()) { val k = this@Reader.get(deep + 1) as? String ?: throw Bad(); all[k] = this@Reader.get(deep + 1) }; all }
                else -> throw Bad()
            }
        }
    }
}
