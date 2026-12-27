package day.vidura.app

import android.content.Context
import android.content.ContextWrapper
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.Timeout
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.nio.file.Files
import java.security.KeyPairGenerator
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit.SECONDS

/** The app's own inbox on this machine's disk. Only the phone's hardware is missing: the half of its key that locks is an ordinary one. */
class InboxTest {
    private val home: File = Files.createTempDirectory("inbox").toFile()
    private val ctx = object : ContextWrapper(null) { override fun createDeviceProtectedStorageContext(): Context = this; override fun getFilesDir() = home }
    private val dir = File(home, "inbox")
    private fun parts() = dir.list().orEmpty().filter { it != "lock" && !it.endsWith(".fact") }
    private fun facts() = dir.list().orEmpty().count { it.endsWith(".fact") }

    /** One that waits for ever is a failure, and does not hold up the others. */
    @get:Rule val limit: Timeout = Timeout.seconds(30)

    @Before fun key() { dir.mkdirs(); File(dir, "lock").writeBytes(KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair().public.encoded) }
    @After fun away() { home.deleteRecursively() }

    /** Gives one whole part, and then nothing until it is let go. `asked`: it is being waited for. */
    private class Slow(private val more: Int = 0) : InputStream() {
        val asked = CountDownLatch(1); val go = CountDownLatch(1); @Volatile var closed = false; private var left = 1 shl 20; private var after = more
        override fun read(): Int = throw IOException("not used")
        override fun read(b: ByteArray, off: Int, len: Int): Int {
            if (left > 0) return minOf(left, len).also { left -= it }
            asked.countDown(); go.await()
            return if (after > 0) minOf(after, len).also { after -= it } else -1
        }
        override fun close() { closed = true }
    }
    private fun share(from: InputStream, wait: Long = 20_000, most: Long = 25L shl 20) = CompletableFuture.supplyAsync { Inbox.addFile(ctx, "application/pdf", most, wait) { "bill.pdf" to from } }
    private fun taken(n: Int) = Inbox.fact("reminder", "answered", JSONObject().put("button", "taken"), "reminder:$n@1")

    private fun answer(key: String, ms: Int) = Inbox.add(ctx, Inbox.fact("reminder", "answered", JSONObject().put("about", key).put("button", "taken"), "reminder:$key@$ms"))

    @Test fun `every tablet has a place of its own, and pressing the same one again is one answer`() {
        answer("dose@2026-12-25T08:00#a", 1); answer("dose@2026-12-25T20:00#a", 2); assertEquals("two hours", 2, facts())
        answer("dose@2026-12-25T08:00#b", 3); assertEquals("two people at one hour", 3, facts())
        answer("dose@2026-12-25T08:00#a", 4); assertEquals("the same again", 3, facts())
    }

    @Test fun `a reading that has only the time after its @ still takes the place of the one before`() {
        for (n in 1..2) Inbox.add(ctx, Inbox.fact("sleep", "nights", JSONObject(), "sleep@$n")); assertEquals(1, facts())
    }

    @Test fun `a very long key is put away too`() { answer("dose@2026-12-25T08:00#" + "a".repeat(400), 1); assertEquals(1, facts()) }

    @Test fun `an answered reminder is put away at once, also while another app keeps us waiting for its file`() {
        val slow = Slow(); val shared = share(slow); assertTrue(slow.asked.await(10, SECONDS))
        try { CompletableFuture.runAsync { Inbox.add(ctx, taken(1)); assertEquals(1, Inbox.count(ctx)) }.get(5, SECONDS) } finally { slow.go.countDown() }
        assertTrue("and the file still arrives", shared.get(10, SECONDS)); assertEquals(2, facts()); assertEquals(1, parts().size)
    }

    @Test fun `a file that does not come in time is not kept, and nothing of it is left, whatever comes later`() {
        val slow = Slow(more = 3 shl 20); assertFalse(share(slow, wait = 1500).get(10, SECONDS))
        assertTrue("it is let go of", slow.closed); assertEquals(emptyList<String>(), parts()); assertEquals(0, facts())
        slow.go.countDown(); Thread.sleep(1000)
        assertEquals("the rest came after all", emptyList<String>(), parts()); assertEquals(0, facts())
        assertTrue("the next one is taken", share("%PDF".byteInputStream()).get(10, SECONDS)); assertEquals(1, facts())
    }

    @Test fun `an app that does not even say the name is not waited for either`() {
        val never = CountDownLatch(1)
        assertFalse(CompletableFuture.supplyAsync { Inbox.addFile(ctx, "application/pdf", 100, 500) { never.await(); "x" to "late".byteInputStream() } }.get(10, SECONDS))
        never.countDown(); Thread.sleep(500); assertEquals(emptyList<String>(), parts()); assertEquals(0, facts())
    }

    @Test fun `one file at a time`() {
        val slow = Slow(); val first = share(slow); assertTrue(slow.asked.await(10, SECONDS))
        val second = try { share("%PDF".byteInputStream()).get(5, SECONDS) } finally { slow.go.countDown() }
        assertFalse(second); assertTrue(first.get(10, SECONDS)); assertEquals(1, facts())
    }

    @Test fun `too large or broken off, nothing of it is left`() {
        assertFalse(share(ByteArray((2 shl 20) + 1).inputStream(), most = 2L shl 20).get(10, SECONDS)); assertEquals(emptyList<String>(), parts())
        val broken = object : InputStream() { var n = 0; override fun read(): Int = throw IOException(); override fun read(b: ByteArray, off: Int, len: Int): Int = if (n++ == 0 && len == 1 shl 20) len else throw IOException("gone") }
        assertFalse(share(broken).get(10, SECONDS)); assertEquals(emptyList<String>(), parts()); assertEquals(0, facts())
        assertTrue("just as large as allowed", share(ByteArray(2 shl 20).inputStream(), most = 2L shl 20).get(10, SECONDS)); assertEquals(2, parts().size)
    }
}
