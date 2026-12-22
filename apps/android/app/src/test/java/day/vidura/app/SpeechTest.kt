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
}
