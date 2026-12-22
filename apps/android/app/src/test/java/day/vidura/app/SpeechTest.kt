package day.vidura.app

import android.content.SharedPreferences
import java.lang.reflect.Proxy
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

    /** `commit` writes now. `apply` writes later, and an app that is stopped before that has kept nothing. */
    @Test fun `the languages somebody chose are on the disk before the answer`() {
        val disk = mutableMapOf("speaks" to "hi-IN"); val waiting = mutableListOf<() -> Unit>()
        val editor = Proxy.newProxyInstance(javaClass.classLoader, arrayOf(SharedPreferences.Editor::class.java)) { self, m, a ->
            when (m.name) {
                "putString" -> { waiting += { disk[a[0] as String] = a[1] as String }; self }
                "remove" -> { waiting += { disk.remove(a[0]) }; self }
                "commit" -> { waiting.forEach { it() }; waiting.clear(); true }
                else -> null
            }
        } as SharedPreferences.Editor
        assertEquals(true, keepSpoken(editor, listOf("te-IN", "en-IN"))); assertEquals("te-IN,en-IN", disk["speaks"])
        keepSpoken(editor, emptyList()); assertEquals(null, disk["speaks"])
    }

    /** The Pixel 7 of 22 December: English of India is there, Hindi can be fetched, Telugu is not known. */
    @Test fun `when the first language is not heard, nobody listens in another before the person says so`() {
        fun of(vararg wanted: String) = plan(wanted.toList(), listOf("en-IN", "en-US"), emptyList(), listOf("hi-IN", "fr-FR"))
        assertEquals("Telugu first", "other", of("te-IN", "en-IN").why)
        assertEquals("English first: it is listened for, and nothing is asked", Plan("", listOf("en-IN")), of("en-IN", "te-IN"))
        assertEquals("Telugu alone", "none", of("te-IN").why)
        assertEquals("not for India alone", "other", of("is-IS", "fr-FR").why)
        assertEquals("fetch", of("hi-IN", "en-IN").why)
        assertEquals("fetching", plan(listOf("hi-IN"), emptyList(), listOf("hi-IN"), emptyList()).why)
    }
}
