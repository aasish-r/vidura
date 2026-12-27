package day.vidura.app

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress
import java.net.InetSocketAddress
import java.util.Base64
import java.util.zip.Deflater

/** An invented server of ours, which answers with bytes that our own code wrote (packages/sync/src/cbor.ts), and an invented small engine. */
class LookTest {
    private val none = "a464686561641829636e6f771b000001a2b741882e6472696e670264726f777380"
    private val two = "a464686561641a00011170636e6f771b000001a2b741882e6472696e670264726f777382a46373657119012c636465761a0012d687616e181863626f7843010203a4637365711a000111706364657605616e0163626f78581effffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"
    private val snap = "a56468656164185a636e6f771b000001a2b741882e6472696e670264726f77738064736e6170a362696404647570746f185865706172747301"
    private fun String.hex() = chunked(2).map { it.toInt(16).toByte() }.toByteArray()
    private fun ByteArray.hex() = joinToString("") { "%02x".format(it) }

    private var says: (HttpExchange) -> Unit = { it.give(200, none.hex()) }; private val heard = mutableListOf<Triple<String, String?, String>>()
    private val server = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).apply { createContext("/") { heard += Triple("${it.requestMethod} ${it.requestURI}", it.requestHeaders.getFirst("Authorization"), it.requestBody.readBytes().hex()); says(it) }; start() }
    private val ask = Look.Ask("http://127.0.0.1:${server.address.port}", 2_000)
    @After fun stop() = server.stop(0)
    private fun HttpExchange.give(code: Int, b: ByteArray) { sendResponseHeaders(code, if (b.isEmpty()) -1 else b.size.toLong()); responseBody.use { it.write(b) } }
    private fun group(vararg was: String) = JSONObject().put("id", "g1").put("token", "a-token").put("after", 41L).put("who", "who:me").put("asked", JSONArray(was.toList()))
    private fun squeeze(b: ByteArray) = Deflater(9, true).run { setInput(b); finish(); val out = ByteArray(b.size + 100); val n = deflate(out); end(); Base64.getUrlEncoder().withoutPadding().encodeToString(out.copyOf(n)) }

    private var engine = 0; private var rows = JSONArray(); private var boxes = listOf<String>()
    private fun look(g: JSONObject, asks: List<String>? = listOf("bill")): Look.Seen? = Look.at(g, ask, { _, r -> engine++; rows = r; listOf(squeeze("a box".toByteArray())) }, { _, b, _ -> boxes = b; asks })

    @Test fun `the question is the one that our server reads, and the token is in no address`() { look(group()); assertEquals(listOf(Triple("POST /v1/pull", "Bearer a-token", "a26561667465721829636d61781a00030d40")), heard) }
    @Test fun `nothing new starts no engine and changes nothing`() { val g = group("old"); val s = look(g)!!; assertFalse(s.rings); assertEquals(g.toString(), s.group.toString()); assertEquals(0, engine) }
    @Test fun `asked by name rings once, and the next look begins after it`() {
        says = { it.give(200, two.hex()) }; val s = look(group())!!; assertTrue(s.rings); assertEquals(70_000L, s.group.getLong("after")); assertEquals(listOf("bill"), s.group.getJSONArray("asked").strings())
        assertEquals("""[{"dev":1234567,"n":24,"box":"AQID"},{"dev":5,"n":1,"box":"${Base64.getUrlEncoder().withoutPadding().encodeToString(ByteArray(30) { -1 })}"}]""", rows.objects().joinToString(",", "[", "]") { """{"dev":${it["dev"]},"n":${it["n"]},"box":"${it["box"]}"}""" }); assertEquals("a box", String(Base64.getUrlDecoder().decode(boxes.single())))
        assertFalse("the same once more", look(s.group)!!.rings); assertTrue("and another thing", look(s.group, listOf("bill", "milk"))!!.rings)
        val over = look(s.group, listOf())!!; assertFalse(over.rings); assertEquals("answered meanwhile", 0, over.group.getJSONArray("asked").length())
    }
    @Test fun `something new that asks nobody rings nothing`() { says = { it.give(200, two.hex()) }; val s = look(group(), listOf())!!; assertFalse(s.rings); assertEquals(70_000L, s.group.getLong("after")) }
    @Test fun `folded together, it goes on behind that and rings nothing`() { says = { it.give(200, snap.hex()) }; val s = look(group("old"))!!; assertFalse(s.rings); assertEquals(88L, s.group.getLong("after")); assertEquals(listOf("old"), s.group.getJSONArray("asked").strings()); assertEquals(0, engine) }
    @Test fun `out of the group, it is looked at no more`() { says = { it.give(401, ByteArray(0)) }; assertNull(look(group())) }
    @Test fun `whatever goes wrong changes nothing, rings nothing, and the next look asks the same`() {
        val g = group("old"); for (bad in listOf<(HttpExchange) -> Unit>({ it.give(500, ByteArray(0)) }, { it.give(429, ByteArray(0)) }, { it.give(200, "<html>".toByteArray()) }, { it.give(200, two.hex().copyOf(60)) }, { it.give(200, "bf".hex()) }, { it.give(200, "9b7fffffffffffffff".hex()) }, { it.give(200, "9a7ffffff0".hex()) }, { it.responseHeaders.add("Location", "http://127.0.0.1:1/"); it.give(302, ByteArray(0)) })) { says = bad; val s = look(g)!!; assertFalse(s.rings); assertEquals(g.toString(), s.group.toString()) }
        says = { it.give(200, two.hex()) }; assertEquals("no engine on this phone", g.toString(), look(g, null)!!.group.toString())
        val broken = Look.at(g, ask, { _, _ -> throw IllegalStateException() }, { _, _, _ -> null })!!; assertFalse(broken.rings); assertEquals(41L, broken.group.getLong("after")); server.stop(0); assertEquals(41L, look(g)!!.group.getLong("after"))
    }
    @Test fun `a detour is not taken, and the token stays with our own address`() {
        val other = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0); var came = 0; other.createContext("/") { came++; it.give(200, two.hex()) }; other.start()
        try { says = { it.responseHeaders.add("Location", "http://127.0.0.1:${other.address.port}/v1/pull"); it.give(302, ByteArray(0)) }; assertFalse(look(group())!!.rings); assertEquals(0, came) } finally { other.stop(0) }
    }
    @Test fun `a box that unpacks without end is no box`() {
        assertNull(Look.inflate(Base64.getUrlDecoder().decode(squeeze(ByteArray(5_000_000))))); assertNull(Look.inflate(byteArrayOf(1, 2, 3))); assertNull(Look.inflate(ByteArray(0))); assertEquals(1000, Look.inflate(Base64.getUrlDecoder().decode(squeeze(ByteArray(1000))))!!.size)
    }

    @Test fun whatRefusesForAMomentIsTriedAgain_andWhatGoesOnRefusingIsNeverNothing() {
        var n = 0; assertEquals("there", Look.again(1) { if (++n < 3) throw IllegalStateException() else "there" }); assertEquals(3, n)
        n = 0; assertTrue(runCatching { Look.again(1) { n++; throw IllegalStateException() } }.isFailure); assertEquals(3, n)
    }
}
