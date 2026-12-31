package day.vidura.app

import com.sun.net.httpserver.HttpServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.URLDecoder

/** An invented Google that does what the real one says of itself: taking back one leave takes back every leave of the same project. */
class MailLeaveTest {
    private val MAIL = "111"; private val WAY = "222"
    /** Leave to the client it was given to. */
    private val stands = linkedMapOf("mail-1" to "$MAIL-app.apps.googleusercontent.com", "mail-2" to "$MAIL-web.apps.googleusercontent.com", "folder-1" to "$WAY-web.apps.googleusercontent.com")
    private val asked = mutableListOf<String>()
    private var answer: Pair<Int, String>? = null
    private val server = HttpServer.create(InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0).apply {
        createContext("/") { x ->
            asked += "${x.requestMethod} ${x.requestURI}"; val (name, leave) = String(x.requestBody.readBytes()).split("=").map { URLDecoder.decode(it, "UTF-8") }; val client = stands[leave]
            val (status, body) = answer ?: when {
                x.requestURI.path == "/tokeninfo" && name == "access_token" -> if (client == null) 400 to """{"error":"invalid_token"}""" else 200 to """{"azp":"$client","aud":"$client","scope":"x"}"""
                x.requestURI.path == "/revoke" && name == "token" && client != null -> { stands.values.removeAll { it.substringBefore("-") == client.substringBefore("-") }; 200 to "{}" }
                else -> 400 to "{}"
            }
            x.sendResponseHeaders(status, body.length.toLong()); x.responseBody.use { it.write(body.toByteArray()) }
        }; start()
    }
    private val google = MailLeave(MAIL, "http://127.0.0.1:${server.address.port}", 2_000)
    @After fun stop() = server.stop(0)

    @Test fun stoppingMailTakesBackMailAndThePersonStaysSignedIn() { assertEquals(true, google.giveBack("mail-1")); assertEquals("the leave for the folder with the key still stands", setOf("folder-1"), stands.keys) }
    @Test fun aLeaveOfTheWayInIsNeitherUsedNorTakenBack() {
        assertEquals(MailLeave.Whose.OTHER, google.whose("folder-1")); assertNull(google.giveBack("folder-1")); assertEquals(3, stands.size); assertTrue(asked.none { "/revoke" in it })
        // Before the owner has moved the app, Google may give a leave to read mail in the project of the way in. Giving that back would end the way in.
        stands["mail-in-the-wrong-place"] = "$WAY-app.apps.googleusercontent.com"; assertNull(google.giveBack("mail-in-the-wrong-place")); assertTrue("folder-1" in stands)
    }
    @Test fun aNumberThatOnlyBeginsTheSameIsAnotherProject() { stands["x"] = "1112-app.apps.googleusercontent.com"; assertEquals(MailLeave.Whose.OTHER, google.whose("x")); stands["y"] = "11-app.apps.googleusercontent.com"; assertEquals(MailLeave.Whose.OTHER, google.whose("y")) }
    @Test fun withoutAProjectNothingIsOurs() { assertEquals(MailLeave.Whose.OTHER, MailLeave("", "http://127.0.0.1:${server.address.port}").whose("mail-1")) }
    @Test fun aLeaveThatIsOverIsGone() { assertEquals(MailLeave.Whose.GONE, google.whose("old")); assertEquals(true, google.giveBack("old")); assertTrue(asked.none { "/revoke" in it }) }
    @Test fun whatIsNotKnownIsNotAYes() {
        for (a in listOf(500 to "{}", 200 to "{}", 200 to "<html>", 200 to """{"azp":""}""", 302 to "{}", 403 to "{}")) { answer = a; assertThrows("$a", IOException::class.java) { google.whose("mail-1") }; assertThrows(IOException::class.java) { google.giveBack("mail-1") } }
        answer = null; server.stop(0); assertThrows(IOException::class.java) { google.giveBack("mail-1") }; assertTrue(asked.none { "/revoke" in it })
    }
    @Test fun theLeaveStandsInNoAddress() { google.giveBack("mail-1"); assertEquals(listOf("POST /tokeninfo", "POST /revoke"), asked); assertFalse(asked.any { "mail-1" in it }) }
}
