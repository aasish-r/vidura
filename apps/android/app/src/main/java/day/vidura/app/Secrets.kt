package day.vidura.app

import android.content.Context
import android.util.Base64
import java.io.File
import javax.crypto.Cipher

/** The three secrets of this device, each 32 bytes, each in a file that only the phone's hardware can open. */
object Secrets {
    private fun file(ctx: Context, name: String) = File(File(ctx.noBackupFilesDir, "keys"), name)
    fun there(ctx: Context, name: String) = file(ctx, name).exists()

    /** The key of the encrypted database. Made once. If it is here and does not open, this throws: a new key would make the records unreadable for good. */
    @Synchronized
    fun database(ctx: Context): ByteArray = load(ctx, "database") ?: Envelope.random(32).also { save(ctx, "database", it) }

    fun load(ctx: Context, name: String): ByteArray? = file(ctx, name).takeIf(File::exists)?.let { Locks.unlock(Locks.Name.OPEN, it.readBytes()) }
    fun save(ctx: Context, name: String, secret: ByteArray) = file(ctx, name).writeWhole(Locks.lock(Locks.Name.OPEN, secret))

    // The sealed seed goes through the seal key, and that key works only inside a fingerprint prompt. So here the lock comes from outside.
    fun saveSealed(ctx: Context, secret: ByteArray, open: Cipher) = file(ctx, SEALED).writeWhole(open.iv + open.doFinal(secret))
    fun sealedNonce(ctx: Context): ByteArray = file(ctx, SEALED).readBytes().copyOf(Envelope.NONCE)
    fun loadSealed(ctx: Context, open: Cipher): ByteArray = file(ctx, SEALED).readBytes().let { open.doFinal(it, Envelope.NONCE, it.size - Envelope.NONCE) }

    fun forget(ctx: Context) { File(ctx.noBackupFilesDir, "keys").deleteRecursively() }
    const val SEALED = "sealed"
}

fun ByteArray.base64(): String = Base64.encodeToString(this, Base64.NO_WRAP)
/** Reads both alphabets, with or without padding. */
fun String.bytes(): ByteArray = Base64.decode(replace('-', '+').replace('_', '/'), Base64.NO_WRAP)
