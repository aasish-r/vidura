package day.vidura.app

import org.junit.Assert.assertEquals
import org.junit.Test

class SpeechTest {
    /** Android's numbers go from 1 to 15 today. One it adds later is told as well. */
    @Test fun `only silence ends in silence, every other end is told`() {
        val told = (1..20).associateWith { whyEnded(it, asked = false) }
        assertEquals("nobody spoke", setOf(6, 7), told.filterValues { it == "" }.keys)
        assertEquals(mapOf(9 to "refused", 12 to "none", 13 to "fetch"), told.filterValues { it != "" && it != "failed" })
    }

    @Test fun `an end the person asked for is no trouble, and a missing language still is`() {
        val asked = (1..20).associateWith { whyEnded(it, asked = true) }
        assertEquals(setOf(9, 12, 13), asked.filterValues { it != "" }.keys)
    }

    @Test fun `only what the person speaks is listened for, in their order`() {
        val has = listOf("en-US", "hi-IN", "te-IN", "en-IN")
        assertEquals(listOf("te-IN", "en-IN"), among(listOf("te-IN", "en-IN"), has))
        assertEquals("the same language from elsewhere", listOf("en-US"), among(listOf("en-GB"), has))
        assertEquals("nothing is put in the place of what is missing", listOf("en-IN"), among(listOf("ta-IN", "en-IN"), has))
        assertEquals(emptyList<String>(), among(listOf("ta-IN"), has))
    }
}
