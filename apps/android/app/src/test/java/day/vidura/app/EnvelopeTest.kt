package day.vidura.app

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.util.Arrays
import javax.crypto.AEADBadTagException

class EnvelopeTest {
    @get:Rule val folder = TemporaryFolder()
    private val swap: (ByteArray) -> ByteArray = { b -> ByteArray(b.size) { (b[it].toInt() xor 0x5A).toByte() } }

    @Test fun `it opens with its own name, and is never the same twice`() {
        for (n in listOf(0, 1, 5000)) { val plain = Envelope.random(n); assertArrayEquals(plain, Envelope.open(Envelope.close(plain, "a", swap), "a", swap)) }
        assert(!Arrays.equals(Envelope.close(ByteArray(9), "a", swap), Envelope.close(ByteArray(9), "a", swap)))
    }

    @Test fun `another name, or one changed bit, does not open`() {
        val box = Envelope.close("tablet".toByteArray(), "a", swap)
        assertThrows(AEADBadTagException::class.java) { Envelope.open(box, "b", swap) }
        for (i in 2 until box.size) assertThrows(AEADBadTagException::class.java) { Envelope.open(box.copyOf().also { it[i] = (it[i].toInt() xor 1).toByte() }, "a", swap) }
    }

    @Test fun `a file is replaced whole, and leaves no second one behind`() {
        val f = File(folder.root, "deep/fact"); f.writeWhole(byteArrayOf(1, 2, 3)); f.writeWhole(byteArrayOf(4))
        assertArrayEquals(byteArrayOf(4), f.readBytes()); assertEquals(listOf("fact"), f.parentFile!!.list()!!.toList())
    }
}
