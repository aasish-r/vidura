package day.vidura.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.URI
import java.net.URLDecoder

/** The way in through the browser, attacked: an answer counts for the one question that waits, once, for ten minutes, and at one address. Google is invented. */
class WayTest {
    private val host = "vidura.example"; private var now = 1_000L
    private val way = Way("1-a.apps.googleusercontent.com", host) { now }
    private fun asked(address: String) = URI(address).rawQuery.split('&').associate { it.substringBefore('=') to URLDecoder.decode(it.substringAfter('='), "UTF-8") }
    private fun yes(state: String?, more: String = "&access_token=leave-1&token_type=Bearer&expires_in=3599&scope=https://www.googleapis.com/auth/drive.appdata", at: String = "https://$host/ga") = "$at#state=$state$more"

    @Test fun itAsksForOneFolderAndForTheAccountEveryTime() {
        val a = way.ask(); assertTrue(a.startsWith("https://accounts.google.com/o/oauth2/v2/auth?")); val q = asked(a)
        assertEquals(mapOf("client_id" to "1-a.apps.googleusercontent.com", "redirect_uri" to "https://$host/ga", "response_type" to "token", "scope" to Drawer.LEAVE, "prompt" to "select_account"), q - "state")
        assertTrue(Regex("app-[A-Za-z0-9_-]{43}").matches(q.getValue("state"))); assertNotEquals("chance, each time", q["state"], asked(way.ask())["state"])
    }
    @Test fun theRightAnswerGivesTheLeaveOnce() {
        val link = yes(asked(way.ask())["state"]); assertTrue(way.waits); assertEquals("leave-1", way.answer(link)?.leave); assertFalse(way.waits); assertNull("the same once more", way.answer(link))
    }
    @Test fun whatNobodyAskedForDoesNothing() { assertNull(way.answer(yes("app-x"))); assertNull(way.answer(yes(""))); assertNull(way.answer(yes(null))); assertNull(way.answer("https://$host/ga")) }
    @Test fun aWrongAnswerLeavesTheQuestionOpen() {
        val s = asked(way.ask()).getValue("state")
        for (bad in listOf(yes("app-x"), yes(""), yes(s.dropLast(1)), yes(s + "A"), yes(s.lowercase() + "x"), "https://$host/ga#access_token=other", yes("other&state=$s"))) { assertNull(bad, way.answer(bad)); assertTrue(way.waits) }
        assertEquals("leave-1", way.answer(yes(s))?.leave)
    }
    @Test fun anAnswerToTheQuestionBeforeDoesNothing() { val old = asked(way.ask())["state"]; val s = asked(way.ask())["state"]; assertNull("another window", way.answer(yes(old))); assertEquals("yes", way.answer(yes(s))?.why) }
    @Test fun itIsGoodForTenMinutes() {
        var s = asked(way.ask())["state"]; now += Way.LASTS; assertEquals("yes", way.answer(yes(s))?.why)
        s = asked(way.ask())["state"]; now += Way.LASTS + 1; assertNull(way.answer(yes(s))); assertFalse(way.waits)
        s = asked(way.ask())["state"]; now -= 1; assertNull("a clock that goes back", way.answer(yes(s)))
    }
    @Test fun aQuestionThatWasGivenUpIsOver() { val s = asked(way.ask())["state"]; way.end(); assertNull(way.answer(yes(s))) }
    @Test fun onlyOurOneAddressCounts() {
        val s = asked(way.ask())["state"]
        for (at in listOf("http://$host/ga", "https://evil.example/ga", "https://$host.evil.example/ga", "https://$host@evil.example/ga", "https://a@$host/ga", "https://$host:8443/ga", "https://$host/g", "https://$host/ga/", "https://$host/ga/x", "https://$host/ga?x=1", "vidura://$host/ga")) assertNull(at, way.answer(yes(s, at = at)))
        assertNull("not behind the #", way.answer("https://$host/ga?state=$s&access_token=leave-1")); assertNull("no address", way.answer("https://$host/ga#a b")); assertNull("%zz", way.answer("https://$host/ga#state=%zz")); assertTrue(way.waits)
    }
    @Test fun aNoIsANo() {
        fun said(more: String) = way.answer(yes(asked(way.ask())["state"], more))!!.also { assertNull(it.leave) }.why
        assertEquals("no", said("&error=access_denied")); assertEquals("failed", said("&error=server_error")); assertEquals("a no beside a leave is a no", "no", said("&error=access_denied&access_token=x&token_type=Bearer&scope=${Drawer.LEAVE}"))
        assertEquals("the tick was taken away", "no", said("&access_token=x&token_type=Bearer&scope=openid")); assertEquals("no", said("&access_token=x&token_type=Bearer&scope=${Drawer.LEAVE}.more"))
        assertEquals("failed", said("&token_type=Bearer&scope=${Drawer.LEAVE}")); assertEquals("failed", said("&access_token=x&token_type=mac&scope=${Drawer.LEAVE}")); assertEquals("two leaves are none", "failed", said("&access_token=x&access_token=y&token_type=Bearer&scope=${Drawer.LEAVE}"))
    }
    @Test fun whatWasSaidDoesNotTellTheLeave() { assertFalse("${way.answer(yes(asked(way.ask())["state"]))}".contains("leave-1")) }
}
