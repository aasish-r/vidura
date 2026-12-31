package day.vidura.app

import java.math.BigInteger
import java.nio.ByteBuffer
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.interfaces.ECPrivateKey
import java.security.interfaces.ECPublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPrivateKeySpec
import java.security.spec.ECPublicKeySpec
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/** Opens what another device locked to this phone, as RFC 8291 has it: the same lock as for a ring in a browser (packages/sync/src/push-lock.ts), with one long record. No Android in here. */
object Sealed {
    /** `mine`: the half that stays. `key`: the open half, 65 bytes. `auth`: a word that only the person's devices know. */
    class Pair(val mine: ByteArray, val key: ByteArray, val auth: ByteArray)

    fun pair(): Pair {
        val made = KeyPairGenerator.getInstance("EC").run { initialize(ECGenParameterSpec("secp256r1")); generateKeyPair() }; val open = (made.public as ECPublicKey).w
        return Pair((made.private as ECPrivateKey).s.fixed(), byteArrayOf(4) + open.affineX.fixed() + open.affineY.fixed(), Envelope.random(16))
    }
    private fun BigInteger.fixed() = toByteArray().let { b -> if (b.size > 32) b.copyOfRange(b.size - 32, b.size) else ByteArray(32 - b.size) + b }

    /** Throws whatever goes wrong: a list that was changed on its way opens as little as one for somebody else. */
    fun open(body: ByteArray, own: Pair): ByteArray {
        val b = ByteBuffer.wrap(body); val salt = ByteArray(16).also(b::get); b.getInt(); val theirs = ByteArray(b.get().toInt() and 255).also(b::get); val box = ByteArray(b.remaining()).also(b::get)
        require(theirs.size == 65 && theirs[0] == 4.toByte())
        val ec = KeyFactory.getInstance("EC"); val curve = java.security.AlgorithmParameters.getInstance("EC").run { init(ECGenParameterSpec("secp256r1")); getParameterSpec(java.security.spec.ECParameterSpec::class.java) }
        val shared = KeyAgreement.getInstance("ECDH").run {
            init(ec.generatePrivate(ECPrivateKeySpec(BigInteger(1, own.mine), curve)))
            doPhase(ec.generatePublic(ECPublicKeySpec(ECPoint(BigInteger(1, theirs.copyOfRange(1, 33)), BigInteger(1, theirs.copyOfRange(33, 65))), curve)), true); generateSecret()
        }
        val first = derived(shared, own.auth, "WebPush: info\u0000".toByteArray() + own.key + theirs, 32)
        val plain = Cipher.getInstance(Envelope.GCM).run {
            init(Cipher.DECRYPT_MODE, SecretKeySpec(derived(first, salt, "Content-Encoding: aes128gcm\u0000".toByteArray(), 16), "AES"), GCMParameterSpec(128, derived(first, salt, "Content-Encoding: nonce\u0000".toByteArray(), 12))); doFinal(box)
        }
        // Behind the text stands a 2, and then nothing but noughts.
        val end = plain.indexOfLast { it != 0.toByte() }; require(end >= 0 && plain[end] == 2.toByte()); return plain.copyOf(end)
    }
    private fun mac(key: ByteArray, what: ByteArray) = Mac.getInstance("HmacSHA256").run { init(SecretKeySpec(key, "HmacSHA256")); doFinal(what) }
    private fun derived(secret: ByteArray, salt: ByteArray, info: ByteArray, n: Int) = mac(mac(salt, secret), info + 1).copyOf(n)
}
