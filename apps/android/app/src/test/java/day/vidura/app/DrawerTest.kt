package day.vidura.app

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.URLDecoder

/** An invented Google on this machine, with a hidden folder and one person's leave. */
class DrawerTest {
    private val leave = "ya29.invented-leave"
    private val files = linkedMapOf<String, Pair<String, String>>()   // id to name and text
    private val asked = mutableListOf<String>()
    private var answer: ((HttpExchange) -> Boolean)? = null
    private var page = 100
    private val server = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).apply { createContext("/", ::serve); start() }
    private val drawer = Drawer("http://127.0.0.1:${server.address.port}", 2_000)
    @After fun stop() = server.stop(0)

    private fun serve(x: HttpExchange) {
        asked += "${x.requestMethod} ${x.requestURI}"; val sent = String(x.requestBody.readBytes())
        if (answer?.invoke(x) == true) return
        if (x.requestHeaders.getFirst("Authorization") != "Bearer $leave") return x.say(401, "{}")
        val q = (x.requestURI.rawQuery ?: "").split("&").filter { it.isNotEmpty() }.associate { it.substringBefore("=") to URLDecoder.decode(it.substringAfter("="), "UTF-8") }
        val path = x.requestURI.path; val id = path.substringAfterLast("/")
        when {
            x.requestMethod == "GET" && path == "/drive/v3/files" -> {
                if (q["spaces"] != "appDataFolder") return x.say(403, "{}")
                val name = Regex("name = '([^']+)' and trashed = false").matchEntire(q["q"]!!)!!.groupValues[1]
                val all = files.filterValues { it.first == name }.keys.toList(); val from = q["pageToken"]?.toInt() ?: 0
                val o = JSONObject().put("files", JSONArray(all.drop(from).take(page).map { JSONObject().put("id", it) })); if (from + page < all.size) o.put("nextPageToken", "${from + page}")
                x.say(200, "$o")
            }
            x.requestMethod == "POST" && path == "/upload/drive/v3/files" && q["uploadType"] == "multipart" -> {
                val line = x.requestHeaders.getFirst("Content-Type").substringAfter("boundary="); val parts = sent.split("--$line").drop(1).dropLast(1).map { it.substringAfter("\r\n\r\n").removeSuffix("\r\n") }
                val about = JSONObject(parts[0]); assertEquals("appDataFolder", about.getJSONArray("parents").getString(0)); assertEquals(2, parts.size)
                val made = "made_${files.size}"; files[made] = about.getString("name") to parts[1]; x.say(200, "{\"id\":\"$made\"}")
            }
            id !in files -> x.say(404, "{}")
            x.requestMethod == "DELETE" -> { files.remove(id); x.sendResponseHeaders(204, -1); x.close() }
            q["alt"] == "media" -> x.say(200, files[id]!!.second)
            else -> x.say(400, "{}")
        }
    }
    private fun HttpExchange.say(code: Int, text: String) { val b = text.toByteArray(); sendResponseHeaders(code, b.size.toLong().let { if (it == 0L) -1 else it }); responseBody.use { it.write(b) } }
    private fun why(work: () -> Unit) = try { work(); "nothing" } catch (e: Exception) { Drawer.why(e) }

    @Test fun `what one phone puts in, another one finds and reads`() {
        assertEquals(emptyList<String>(), drawer.list(leave)); val text = "{\"key\":\"invented \u0905 key\"}"
        val id = drawer.write(leave, text); assertEquals(listOf(id), drawer.list(leave)); assertEquals(text, drawer.read(leave, id))
        val second = drawer.write(leave, "{}"); assertEquals("beside it, not over it", listOf(id, second), drawer.list(leave)); assertEquals(text, drawer.read(leave, id))
        drawer.remove(leave, id); assertEquals(listOf(second), drawer.list(leave)); drawer.remove(leave, id)   // twice is once
    }
    @Test fun `another file in the folder is not ours`() { files["x1"] = "other.json" to "{}"; assertEquals(emptyList<String>(), drawer.list(leave)) }
    @Test fun `a long list is read to its end`() { page = 2; repeat(5) { drawer.write(leave, "{}") }; assertEquals(5, drawer.list(leave).size) }
    @Test fun `a folder that could not be read is never an empty one`() {
        assertEquals("a leave that is over", "leave", why { drawer.list("old") })
        for ((code, said) in listOf(403 to "leave", 429 to "failed", 500 to "failed", 302 to "failed")) { answer = { it.say(code, "{\"files\":[]}"); true }; assertEquals("$code", said, why { drawer.list(leave) }) }
        for (bad in listOf("", "<html>", "[]", "{}", "{\"files\":3}")) { answer = { it.say(200, bad); true }; assertEquals(bad, "failed", why { drawer.list(leave) }) }
        answer = { it.say(200, "{\"files\":[],\"nextPageToken\":\"1\"}"); true }; assertEquals("a list without an end", "failed", why { drawer.list(leave) })
        answer = null; server.stop(0); assertEquals("offline", why { drawer.list(leave) })
    }
    @Test fun `the leave goes to one address, and a detour is not taken`() {
        val other = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0); var came = 0; other.createContext("/") { came++; it.say(200, "{\"files\":[]}") }; other.start()
        try { answer = { it.responseHeaders.add("Location", "http://127.0.0.1:${other.address.port}/drive/v3/files"); it.say(302, "x"); true }; assertEquals("failed", why { drawer.list(leave) }); assertEquals(0, came) } finally { other.stop(0) }
        assertTrue(asked.isNotEmpty()); assertFalse("the leave is in no address", asked.any { leave in it })
    }
    @Test fun `an id cannot lead out of the folder`() {
        for (bad in listOf("", "../../oauth2/v3/tokeninfo", "a?alt=media&x", "a/b", "a%2Fb", "a b")) { assertEquals(bad, "failed", why { drawer.read(leave, bad) }); assertEquals(bad, "failed", why { drawer.remove(leave, bad) }) }
        assertEquals("nothing was asked", 0, asked.size)
        answer = { it.say(200, "{\"files\":[{\"id\":\"../x\"}]}"); true }; assertEquals("nor one that Google sends", "failed", why { drawer.list(leave) })
    }
    @Test fun `only JSON goes in, and nothing that ends its part`() { for (bad in listOf("", "x", "{\"a\":\"--vidura-part-7f3a\"}")) assertEquals(bad, "failed", why { drawer.write(leave, bad) }); assertEquals(0, asked.size) }
    @Test fun `a huge answer is not taken in`() { files["big"] = Drawer.NAME to "x".repeat(70_000); assertEquals("failed", why { drawer.read(leave, "big") }) }
    @Test fun `a fault says neither the leave nor the key`() {
        files["k"] = Drawer.NAME to "{\"key\":\"SECRET\"}"; answer = { it.say(500, "$leave SECRET"); true }
        try { drawer.read(leave, "k"); throw AssertionError("it went through") } catch (e: Drawer.Refused) { assertEquals("failed", e.message); assertEquals(null, e.cause) }
    }
    @Test fun `a file that is gone is said to be gone`() = assertEquals("gone", why { drawer.read(leave, "never") })
}
