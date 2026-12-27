package day.vidura.app

import android.app.Activity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Scope
import org.json.JSONArray
import java.util.concurrent.Executors

/**
 * "Continue with Google" on a phone (docs/decisions/208). Google's own sheet asks, because Google refuses its page inside a web view.
 * The leave stays in this object, in memory, and the page never sees it. It opens one hidden folder and nothing else of the account.
 */
@CapacitorPlugin(name = "Google")
class GooglePlugin : Plugin() {
    private lateinit var sheet: ActivityResultLauncher<IntentSenderRequest>
    private val apart = Executors.newSingleThreadExecutor()
    private val drawer = Drawer()
    /** The question on the screen. There is one at a time. */
    private var asked: PluginCall? = null
    @Volatile private var leave: String? = null

    override fun load() {
        sheet = bridge.registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { r ->
            val call = asked; asked = null
            if (call != null) {
                if (r.resultCode != Activity.RESULT_OK || r.data == null) call.say("no")
                else try { call.took(Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(r.data)) } catch (e: Exception) { call.fault(e) }
            }
        }
    }
    override fun handleOnDestroy() { leave = null; apart.shutdownNow() }

    /** yes, no (closed or refused), offline, or cannot (no Google on this phone, or Google does not know this app: `code` says which). */
    @PluginMethod
    fun ask(call: PluginCall) = activity.runOnUiThread {
        val here = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context)
        if (here != ConnectionResult.SUCCESS) call.say("cannot", here)
        else if (asked != null) call.say("no")
        else {
            asked = call; leave = null
            val what = AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(Drawer.LEAVE))).build()
            Identity.getAuthorizationClient(activity).authorize(what)
                .addOnSuccessListener { r ->
                    val page = r.pendingIntent
                    if (r.hasResolution() && page != null) try { sheet.launch(IntentSenderRequest.Builder(page.intentSender).build()) } catch (e: Exception) { asked = null; call.fault(e) }
                    else { asked = null; call.took(r) }
                }
                .addOnFailureListener { asked = null; call.fault(it) }
        }
    }

    @PluginMethod
    fun list(call: PluginCall) = call.within { json("ids" to JSONArray(drawer.list(it))) }
    @PluginMethod
    fun read(call: PluginCall) = call.within { json("text" to drawer.read(it, call.getString("id")!!)) }
    @PluginMethod
    fun write(call: PluginCall) = call.within { json("id" to drawer.write(it, call.getString("text")!!)) }
    @PluginMethod
    fun remove(call: PluginCall) = call.within { drawer.remove(it, call.getString("id")!!); json() }

    /** Somebody can take the tick away in Google's sheet and still press "Continue". That is a no. */
    private fun PluginCall.took(r: AuthorizationResult) { val t = r.accessToken; if (t == null || Drawer.LEAVE !in r.grantedScopes) say("no") else { leave = t; say("yes") } }
    private fun PluginCall.say(what: String, code: Int? = null) = resolve(json("is" to what, "code" to code))
    private fun PluginCall.fault(e: Exception) = when (val code = (e as? ApiException)?.statusCode) {
        CommonStatusCodes.CANCELED -> say("no")
        CommonStatusCodes.NETWORK_ERROR, CommonStatusCodes.TIMEOUT -> say("offline")
        else -> say("cannot", code)
    }
    private fun PluginCall.within(work: (String) -> com.getcapacitor.JSObject) {
        val t = leave ?: return reject("leave", "leave")
        apart.execute { try { resolve(work(t)) } catch (e: Exception) { val why = Drawer.why(e); if (why == "leave") leave = null; reject(why, why) } }
    }
}
