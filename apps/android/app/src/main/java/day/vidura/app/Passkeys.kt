package day.vidura.app

import androidx.credentials.CreatePublicKeyCredentialRequest
import androidx.credentials.CreatePublicKeyCredentialResponse
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetPublicKeyCredentialOption
import androidx.credentials.PublicKeyCredential
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/** Hands the page's question to Android's Credential Manager and its answer back. Both are the standard's own JSON, and nothing in them is looked at here. */
@CapacitorPlugin(name = "Passkeys")
class PasskeysPlugin : Plugin() {
    private val scope = MainScope()
    private val manager by lazy { CredentialManager.create(context) }
    override fun handleOnDestroy() = scope.cancel()

    @PluginMethod
    fun create(call: PluginCall) = scope.answer(call) {
        val made = manager.createCredential(activity, CreatePublicKeyCredentialRequest(call.getString("json")!!)) as CreatePublicKeyCredentialResponse
        json("json" to made.registrationResponseJson)
    }

    @PluginMethod
    fun get(call: PluginCall) = scope.answer(call) {
        try {
            val got = manager.getCredential(activity, GetCredentialRequest(listOf(GetPublicKeyCredentialOption(call.getString("json")!!)))).credential as PublicKeyCredential
            json("json" to got.authenticationResponseJson)
        } catch (_: GetCredentialCancellationException) { json() } catch (_: NoCredentialException) { json() }
    }
}

fun CoroutineScope.answer(call: PluginCall, make: suspend () -> com.getcapacitor.JSObject?) {
    launch(Dispatchers.Main) { try { make().let { if (it == null) call.resolve() else call.resolve(it) } } catch (e: Exception) { call.failed(e) } }
}
