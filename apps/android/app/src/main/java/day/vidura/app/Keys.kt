package day.vidura.app

import android.app.KeyguardManager
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG
import android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import android.hardware.biometrics.BiometricPrompt
import android.os.CancellationSignal
import android.security.keystore.KeyPermanentlyInvalidatedException
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import javax.crypto.Cipher

/** The seeds of the vault and of the sealed values, kept for the core. */
@CapacitorPlugin(name = "Keys")
class KeysPlugin : Plugin() {
    @PluginMethod
    fun load(call: PluginCall) {
        val name = call.getString("which")!!
        if (!Secrets.there(context, name)) return call.resolve(json())
        if (name != Secrets.SEALED) return call.answer { json("seed" to Secrets.load(context, name)!!.base64()) }
        // After a new fingerprint this key is gone for good. The page is told that, and not "none here".
        val open = try { Locks.decryptor(Locks.Name.SEAL, Secrets.sealedNonce(context)) } catch (_: KeyPermanentlyInvalidatedException) { return call.failed(Unreadable()) } catch (e: Exception) { return call.failed(e) }
        touch(open, no = { call.reject("cancelled", "cancelled") }) { call.answer { json("seed" to Secrets.loadSealed(context, it).base64()) } }
    }

    @PluginMethod
    fun save(call: PluginCall) {
        val name = call.getString("which")!!; val seed = call.getString("seed")!!.bytes()
        if (name != Secrets.SEALED) return call.answer { Secrets.save(context, name, seed); null }
        val open = try { encryptor() } catch (e: Exception) { return call.failed(e) }
        touch(open, no = { call.reject("cancelled", "cancelled") }) { call.answer { Secrets.saveSealed(context, seed, it); null } }
    }
    /** Saving again is how the seal comes back after a new fingerprint, so here the dead key is replaced. */
    private fun encryptor(): Cipher = try { Locks.encryptor(Locks.Name.SEAL) } catch (_: KeyPermanentlyInvalidatedException) { Locks.remove(Locks.Name.SEAL); Locks.encryptor(Locks.Name.SEAL) }

    @PluginMethod
    fun canSeal(call: PluginCall) = call.resolve(json("leave" to when (context.getSystemService(BiometricManager::class.java).canAuthenticate(BIOMETRIC_STRONG)) {
        BiometricManager.BIOMETRIC_SUCCESS -> "yes"
        BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "ask"
        else -> "cannot"
    }))

    /**
     * The phone's own lock, asked now: a finger, a face or its code. For whatever changes who can open the records. "none" is said only when the phone itself knows no
     * lock at all. Closed, refused, timed out or broken is "no", because none of those says that there is no lock.
     */
    @PluginMethod
    fun prove(call: PluginCall) {
        if (!context.getSystemService(KeyguardManager::class.java).isDeviceSecure) return call.resolve(json("lock" to "none"))
        activity.runOnUiThread {
            val why = when (call.getString("why")) { "take" -> R.string.take; "forget" -> R.string.forget; else -> R.string.prove }
            BiometricPrompt.Builder(context).setTitle(context.getString(why)).setAllowedAuthenticators(BIOMETRIC_STRONG or DEVICE_CREDENTIAL).build()
                .authenticate(CancellationSignal(), context.mainExecutor, object : BiometricPrompt.AuthenticationCallback() {
                    override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = call.resolve(json("lock" to "yes"))
                    override fun onAuthenticationError(code: Int, text: CharSequence) = call.resolve(json("lock" to "no"))
                })
        }
    }

    private fun touch(key: Cipher, no: () -> Unit, yes: (Cipher) -> Unit) = activity.runOnUiThread {
        val screen = context.mainExecutor
        BiometricPrompt.Builder(context).setTitle(context.getString(R.string.touch)).setAllowedAuthenticators(BIOMETRIC_STRONG)
            .setNegativeButton(context.getString(android.R.string.cancel), screen) { _, _ -> no() }.build()
            .authenticate(BiometricPrompt.CryptoObject(key), CancellationSignal(), screen, object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = yes(result.cryptoObject.cipher!!)
                override fun onAuthenticationError(code: Int, text: CharSequence) = no()
            })
    }
}
