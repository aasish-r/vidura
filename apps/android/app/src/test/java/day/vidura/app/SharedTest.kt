package day.vidura.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** What another app may hand over as a file. */
class SharedTest {
    @Test fun aPictureAndAPdfAreTakenByTheirOwnType() {
        assertEquals("application/pdf", Shared.type("application/pdf", null)); assertEquals("image/jpeg", Shared.type("image/jpeg", "image/jpeg"))
        assertEquals("image/png", Shared.type("image/*", "image/png")); assertEquals("shared.png", Shared.name("image/png")); assertEquals("shared.pdf", Shared.name("application/pdf"))
    }
    @Test fun nothingElseIs() { for ((said, own) in listOf("image/svg+xml" to "image/svg+xml", "image/*" to "image/svg+xml", "image/*" to null, "image/*" to "text/html", "video/mp4" to "video/mp4", null to null)) assertNull("$said $own", Shared.type(said, own)) }
}
