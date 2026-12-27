package day.vidura.app

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * The hidden folder that Google Drive keeps for Vidura in a person's own account, and four things that can be done with it. No other file of theirs can be reached.
 * What stands in our file, which one counts and what follows from it is the page's business. Here nothing is looked at and nothing is kept.
 */
class Drawer(private val at: String = GOOGLE, private val wait: Int = 20_000) {
    /** `why` is all that is said of a fault: "leave" (Google does not let us in, or no longer), "gone", or "failed". Google's own words stay here. No connection is an IOException of its own, and never an empty folder. */
    class Refused(val why: String) : Exception(why)

    /** Our files in there, the oldest first. All of them, or a fault: half a list would look like a whole one. */
    fun list(leave: String): List<String> {
        val ids = mutableListOf<String>(); var next = ""
        repeat(PAGES) {
            val ask = mapOf("spaces" to FOLDER, "q" to "name = '$NAME' and trashed = false", "orderBy" to "createdTime", "pageSize" to "100", "fields" to "nextPageToken,files(id)") + if (next.isEmpty()) emptyMap() else mapOf("pageToken" to next)
            val page = parsed(send("GET", "$FILES?" + ask.entries.joinToString("&") { "${it.key}=${it.value.coded()}" }, leave))
            val files = page.optJSONArray("files") ?: throw Refused("failed")
            for (n in 0 until files.length()) ids += id(files.getJSONObject(n).optString("id"))
            next = page.optString("nextPageToken"); if (next.isEmpty()) return ids
        }
        throw Refused("failed")
    }

    fun read(leave: String, id: String): String = send("GET", "$FILES/${id(id)}?alt=media", leave)

    /** Puts a new file in, beside any other. Nothing is ever written over. */
    fun write(leave: String, text: String): String {
        val about = JSONObject().put("name", NAME).put("parents", JSONArray().put(FOLDER)).put("mimeType", TYPE)
        // Neither part can hold the line between them: both are JSON, or are refused.
        try { JSONObject(text) } catch (_: Exception) { throw Refused("failed") }
        if (text.contains(LINE)) throw Refused("failed")
        val body = "--$LINE\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n$about\r\n--$LINE\r\nContent-Type: $TYPE\r\n\r\n$text\r\n--$LINE--\r\n"
        return id(parsed(send("POST", "/upload$FILES?uploadType=multipart&fields=id", leave, body)).optString("id"))
    }

    /** A file that is not there any more is as good as taken away. */
    fun remove(leave: String, id: String) { try { send("DELETE", "$FILES/${id(id)}", leave) } catch (e: Refused) { if (e.why != "gone") throw e } }

    private fun send(how: String, path: String, leave: String, body: String? = null): String {
        val c = URL(at + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = how; c.connectTimeout = wait; c.readTimeout = wait; c.useCaches = false
            c.instanceFollowRedirects = false   // the leave goes to the one address and to no other
            c.setRequestProperty("Authorization", "Bearer $leave")
            if (body != null) { c.doOutput = true; c.setRequestProperty("Content-Type", "multipart/related; boundary=$LINE"); c.outputStream.use { it.write(body.toByteArray()) } }
            return when (c.responseCode) {
                200, 204 -> c.inputStream.use { some(it) }
                401, 403 -> throw Refused("leave")
                404 -> throw Refused("gone")
                else -> throw Refused("failed")
            }
        } finally { c.disconnect() }
    }

    /** To its end, or to where it is too much. */
    private fun some(from: InputStream): String {
        val all = ByteArrayOutputStream(); val part = ByteArray(4096)
        while (true) { val n = from.read(part); if (n < 0) return String(all.toByteArray()); all.write(part, 0, n); if (all.size() > MOST) throw Refused("failed") }
    }

    private fun parsed(s: String) = try { JSONObject(s) } catch (_: Exception) { throw Refused("failed") }
    private fun String.coded() = URLEncoder.encode(this, "UTF-8")
    /** Goes into an address, so it is what Google's ids are made of, and nothing else. */
    private fun id(s: String) = if (Regex("[A-Za-z0-9_-]{1,200}").matches(s)) s else throw Refused("failed")

    companion object {
        const val LEAVE = "https://www.googleapis.com/auth/drive.appdata"
        const val NAME = "vidura-key.json"
        private const val GOOGLE = "https://www.googleapis.com"
        private const val FILES = "/drive/v3/files"
        private const val FOLDER = "appDataFolder"
        private const val TYPE = "application/json"
        private const val LINE = "vidura-part-7f3a"
        private const val MOST = 64 * 1024
        private const val PAGES = 20

        /** What the page is told of a fault: a word of ours, and never the text of it. */
        fun why(e: Throwable) = when (e) { is Refused -> e.why; is IOException -> "offline"; else -> "failed" }
    }
}
