package day.vidura.app

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * Two things that Google is asked about a leave for mail, and never about another: whose it is, and to take it back (docs/decisions/235).
 * Taking one leave back takes back every leave that the person gave to the same project of ours. The way in lives in another project, and that is what keeps them signed in.
 * So a leave is used and given back only when Google itself says that it belongs to the project for mail. Until the owner has moved the app there it does not, and then nothing is read and nothing is taken back.
 */
class MailLeave(private val project: String, private val at: String = GOOGLE, private val wait: Int = 20_000) {
    enum class Whose { MAIL, OTHER, GONE }

    /** No connection, or an answer that says nothing, is an IOException: then it is not known, and not known is not yes. */
    fun whose(leave: String): Whose {
        val (status, body) = send("/tokeninfo", "access_token", leave)
        if (status == 400 || status == 401) return Whose.GONE
        val client = if (status == 200) try { JSONObject(body).run { optString("azp").ifEmpty { optString("aud") } } } catch (_: Exception) { "" } else ""
        if (client.isEmpty()) throw IOException("no answer")
        return if (project.isNotEmpty() && client.substringBefore('-') == project) Whose.MAIL else Whose.OTHER
    }

    /** true: Google says that it is gone. false: it did not say so. null: this leave is not one for mail, and nothing was asked of Google that could end the way in. */
    fun giveBack(leave: String): Boolean? = when (whose(leave)) { Whose.OTHER -> null; Whose.GONE -> true; Whose.MAIL -> send("/revoke", "token", leave).first == 200 }

    /** The leave goes in the body, and not in an address that somebody writes down. */
    private fun send(path: String, name: String, leave: String): Pair<Int, String> {
        val c = URL(at + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = wait; c.readTimeout = wait; c.useCaches = false; c.instanceFollowRedirects = false
            c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded"); c.outputStream.use { it.write("$name=${URLEncoder.encode(leave, "UTF-8")}".toByteArray()) }
            val status = c.responseCode
            return status to if (status == 200) c.inputStream.use { s -> val b = ByteArray(8192); var n = 0; while (n < b.size) { val m = s.read(b, n, b.size - n); if (m < 0) break; n += m }; String(b, 0, n) } else ""
        } finally { c.disconnect() }
    }

    private companion object { const val GOOGLE = "https://oauth2.googleapis.com" }
}
