package day.vidura.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** What is true when Google gives no leave for mail. */
class MailSaysTest {
    @Test fun whatWasNeverGivenHasNotEnded() { assertEquals("none", MailSays.none(false)); assertEquals("ended", MailSays.none(true)) }
    @Test fun aLineThatIsGoneIsNoWordAboutThisApp() { for (c in listOf(7, 8, 14, 15, 20, 22)) assertTrue("$c", MailSays.soon(c)); for (c in listOf(1, 2, 3, 9, 10, 16, 17)) assertFalse("$c", MailSays.soon(c)) }
    @Test fun eachWayOutOfGooglesPageIsToldApart() {
        assertEquals("what Google says afterwards counts, and not how its page ended", "yes", MailSays.asked("yes", false, 16))
        assertEquals("a no, or shut", "closed", MailSays.asked("ask", false, 16)); assertEquals("shut without a word", "closed", MailSays.asked("ask", false, null)); assertEquals("gone through without the box", "unticked", MailSays.asked("ask", true, null))
        assertEquals("an app that Google does not know", "cannot", MailSays.asked("ask", false, 10)); assertEquals("no line", "failed", MailSays.asked("ask", false, 7))
    }
}
