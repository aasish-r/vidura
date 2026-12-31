package day.vidura.app

import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.security.keystore.StrongBoxUnavailableException
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.PrivateKey
import java.security.PublicKey
import java.security.spec.MGF1ParameterSpec
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.OAEPParameterSpec
import javax.crypto.spec.PSource

/**
 * The keys that never leave the phone's hardware.
 *
 * | Key    | Works when                                   | Opens                                      |
 * | open   | the phone is unlocked (Android 15 and later) | the database key and the vault seed        |
 * | seal   | a fingerprint was just given, each time      | the seed of the sealed values              |
 * | inbox  | locks always, opens as `open` does           | facts that came while the app was closed   |
 * | agenda | always, also before the first unlock         | the words of the reminders, nothing else   |
 * | news   | after the first unlock                       | what is needed to look at one's groups (218) |
 * | lists  | after the first unlock                       | the key and the token for the list that another device leaves for this phone (237) |
 * | near   | after the first unlock, because of where its file lies | the circles of reminders that a place may bring forward |
 * | focus  | after the first unlock                       | the focus that runs, and what was answered in it (issue 191) |
 *
 * On Android 12 to 14 a key that asks for an unlocked phone is deleted when the person removes the screen lock (Google's page for
 * `setUnlockedDeviceRequired` says so). Someone without a passkey would lose everything, so there the rule is left out.
 */
object Locks {
    enum class Name { OPEN, SEAL, INBOX, AGENDA, NEAR, NEWS, FOCUS, LISTS; val alias get() = name.lowercase() }
    /** These have to open while the phone is locked: what rings, what a place brings forward, a group's question, what another device changed, and a focus that goes on after a restart. */
    private val whileLocked = setOf(Name.AGENDA, Name.NEAR, Name.NEWS, Name.FOCUS, Name.LISTS)

    private const val PROVIDER = "AndroidKeyStore"
    private val store: KeyStore get() = KeyStore.getInstance(PROVIDER).apply { load(null) }
    private val rsa = OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT)   // the hardware offers no other pair on every phone

    fun there(name: Name) = store.containsAlias(name.alias)
    fun remove(name: Name) = store.deleteEntry(name.alias)

    private fun spec(name: Name, purposes: Int = KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT) = KeyGenParameterSpec.Builder(name.alias, purposes).apply {
        if (name !in whileLocked && Build.VERSION.SDK_INT >= 35) setUnlockedDeviceRequired(true)
        // A new fingerprint on the phone destroys this key. That is Android's default, and it is kept on purpose.
        if (name == Name.SEAL) { setUserAuthenticationRequired(true); setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG) }
    }

    /** The key, made at first use. Only for locking: opening with a key made this minute would hide that the old one is gone. */
    @Synchronized
    fun make(name: Name): SecretKey {
        (store.getKey(name.alias, null) as SecretKey?)?.let { return it }
        fun generate(strong: Boolean) = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER).run {
            init(spec(name).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).setIsStrongBoxBacked(strong).build())
            generateKey()
        }
        // The separate security chip where there is one. It is slow, so not for the agenda, which has to be quick when it rings.
        return if (name in whileLocked) generate(false) else try { generate(true) } catch (_: StrongBoxUnavailableException) { generate(false) }
    }

    fun encryptor(name: Name): Cipher = Cipher.getInstance(Envelope.GCM).apply { init(Cipher.ENCRYPT_MODE, make(name)) }
    fun decryptor(name: Name, nonce: ByteArray): Cipher {
        val key = store.getKey(name.alias, null) as SecretKey? ?: throw Unreadable()
        return Cipher.getInstance(Envelope.GCM).apply { init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, nonce)) }
    }

    /** Small things, straight through the hardware: a nonce, then what it locked. */
    fun lock(name: Name, plain: ByteArray): ByteArray = encryptor(name).run { iv + doFinal(plain) }
    fun unlock(name: Name, box: ByteArray): ByteArray = decryptor(name, box.copyOf(Envelope.NONCE)).doFinal(box, Envelope.NONCE, box.size - Envelope.NONCE)

    /** The half of the inbox key that only locks. It may be used at any time, so a fact can be put away on a locked phone. */
    @Synchronized
    fun inboxLock(): PublicKey {
        store.getCertificate(Name.INBOX.alias)?.let { return it.publicKey }
        return KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_RSA, PROVIDER).run {
            initialize(spec(Name.INBOX).setKeySize(2048).setDigests(KeyProperties.DIGEST_SHA256).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_RSA_OAEP).build())
            generateKeyPair().public
        }
    }
    fun wrapForInbox(lock: PublicKey, key: ByteArray): ByteArray = Cipher.getInstance(OAEP).run { init(Cipher.ENCRYPT_MODE, lock, rsa); doFinal(key) }
    fun unwrapFromInbox(wrapped: ByteArray): ByteArray {
        val key = store.getKey(Name.INBOX.alias, null) as PrivateKey? ?: throw Unreadable()
        return Cipher.getInstance(OAEP).run { init(Cipher.DECRYPT_MODE, key, rsa); doFinal(wrapped) }
    }
    private const val OAEP = "RSA/ECB/OAEPPadding"
}

/** Something is here and its lock no longer opens. Never to be taken for "nothing here". */
class Unreadable : Exception()
