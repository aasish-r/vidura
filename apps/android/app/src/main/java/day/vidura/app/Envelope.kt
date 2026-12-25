package day.vidura.app

import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/**
 * Something locked with a fresh key, and that key locked by one in the phone's hardware. The hardware is slow and takes little at a time,
 * so it only ever sees the 32 bytes of the fresh key.
 * Bytes: the length of the wrapped key (2), the wrapped key, the nonce (12), what is locked with its tag.
 */
object Envelope {
    fun close(plain: ByteArray, name: String, wrap: (ByteArray) -> ByteArray): ByteArray {
        val key = random(32)
        val c = Cipher.getInstance(GCM).apply { init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES")); updateAAD(name.toByteArray()) }
        val wrapped = wrap(key); key.fill(0)
        val box = c.doFinal(plain)
        return ByteBuffer.allocate(2 + wrapped.size + NONCE + box.size).putShort(wrapped.size.toShort()).put(wrapped).put(c.iv).put(box).array()
    }

    /** `name` has to be the one it was closed with, so that one file cannot be put in the place of another. */
    fun open(sealed: ByteArray, name: String, unwrap: (ByteArray) -> ByteArray): ByteArray {
        val b = ByteBuffer.wrap(sealed)
        val wrapped = ByteArray(b.short.toInt()).also(b::get)
        val nonce = ByteArray(NONCE).also(b::get)
        val box = ByteArray(b.remaining()).also(b::get)
        val key = unwrap(wrapped)
        try {
            return Cipher.getInstance(GCM).apply { init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), GCMParameterSpec(128, nonce)); updateAAD(name.toByteArray()) }.doFinal(box)
        } finally { key.fill(0) }
    }

    fun random(n: Int) = ByteArray(n).also { SecureRandom().nextBytes(it) }
    const val GCM = "AES/GCM/NoPadding"
    const val NONCE = 12
}

/** Written whole or not at all, and on the disk before this returns. */
fun File.writeWhole(bytes: ByteArray) {
    parentFile?.mkdirs()
    val next = File(parentFile, "$name.next")
    FileOutputStream(next).use { it.write(bytes); it.fd.sync() }
    check(next.renameTo(this)) { "could not put the file in its place" }
}
