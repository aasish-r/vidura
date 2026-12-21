package day.vidura.spike.cap

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyInfo
import android.security.keystore.KeyProperties
import android.util.Base64
import net.zetetic.database.sqlcipher.SQLiteDatabase
import java.io.File
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec

/** One encrypted database, opened from Kotlin whether or not a screen exists. */
object Vault {
    private const val ALIAS = "spike-db-wrap"
    @Volatile private var db: SQLiteDatabase? = null

    init { System.loadLibrary("sqlcipher") }

    private fun wrapKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(
                KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256)
                    .build()
            )
        }.generateKey()
    }

    fun securityLevel(): Int {
        val k = wrapKey()
        val info = SecretKeyFactory.getInstance(k.algorithm, "AndroidKeyStore").getKeySpec(k, KeyInfo::class.java) as KeyInfo
        return if (android.os.Build.VERSION.SDK_INT >= 31) info.securityLevel else -99
    }

    /** 32 random bytes, stored only wrapped by a Keystore key. */
    private fun databaseKey(ctx: Context): ByteArray {
        val prefs = ctx.getSharedPreferences("vault", Context.MODE_PRIVATE)
        prefs.getString("wrapped", null)?.let { stored ->
            val b = Base64.decode(stored, Base64.NO_WRAP)
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.DECRYPT_MODE, wrapKey(), GCMParameterSpec(128, b, 0, 12))
            return c.doFinal(b, 12, b.size - 12)
        }
        val raw = ByteArray(32).also { SecureRandom().nextBytes(it) }
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, wrapKey())
        check(prefs.edit().putString("wrapped", Base64.encodeToString(c.iv + c.doFinal(raw), Base64.NO_WRAP)).commit())
        return raw
    }

    @Synchronized
    fun open(ctx: Context): SQLiteDatabase = db ?: run {
        val f: File = ctx.getDatabasePath("spike.db").also { it.parentFile?.mkdirs() }
        // The x'..' form hands SQLCipher the raw key, so no slow passphrase derivation at each start.
        val key = "x'" + databaseKey(ctx).joinToString("") { "%02x".format(it) } + "'"
        val d = SQLiteDatabase.openOrCreateDatabase(f, key.toByteArray(), null, null)
        d.enableWriteAheadLogging()
        d.execSQL("CREATE TABLE IF NOT EXISTS inbox(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, source TEXT NOT NULL, body TEXT NOT NULL)")
        db = d
        d
    }
}
