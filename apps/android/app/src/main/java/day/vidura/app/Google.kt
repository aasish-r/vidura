package day.vidura.app

import android.accounts.Account
import android.accounts.AccountManager
import android.app.Activity
import android.content.Intent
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
import com.google.android.gms.auth.GoogleAuthUtil
import com.google.android.gms.common.AccountPicker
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
    private lateinit var accounts: ActivityResultLauncher<Intent>
    private val apart = Executors.newSingleThreadExecutor()
    private val drawer = Drawer()
    /** The question on the screen. There is one at a time. */
    private var asked: PluginCall? = null
    @Volatile private var leave: String? = null

    override fun load() {
        accounts = bridge.registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
            val name = r.data?.getStringExtra(AccountManager.KEY_ACCOUNT_NAME); val type = r.data?.getStringExtra(AccountManager.KEY_ACCOUNT_TYPE)
            if (r.resultCode != Activity.RESULT_OK || name == null || type != GOOGLE) { val call = asked; asked = null; call?.say("no") } else leaveOf(Account(name, type))
        }
        sheet = bridge.registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { r ->
            val call = asked; asked = null
            if (call != null) {
                if (r.resultCode != Activity.RESULT_OK || r.data == null) call.say("no")
                else try { call.took(Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(r.data)) } catch (e: Exception) { call.fault(e) }
            }
        }
    }
    override fun handleOnDestroy() { leave = null; apart.shutdownNow() }

    /**
     * Which account, and then its leave. The list of accounts is shown every time: Google itself would take the one of the first time without a word, and whoever chose
     * the wrong one would stand before an empty folder for ever (the owner, 27 December 2026). The name of the account goes back to Google and nowhere else, and is not kept.
     * `quiet`: right after something was cleared away, in the same tap. The leave from a moment ago still counts then, and nobody is asked twice.
     * yes, no (closed or refused), offline, or cannot (no Google on this phone, or Google does not know this app: `code` says which).
     */
    @PluginMethod
    fun ask(call: PluginCall) = activity.runOnUiThread {
        val here = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context)
        if (here != ConnectionResult.SUCCESS) call.say("cannot", here)
        else if (asked != null) call.say("no")
        else if (call.getBoolean("quiet") == true && leave != null) call.say("yes")
        else {
            asked = call; leave = null
            val list = AccountPicker.AccountChooserOptions.Builder().setAllowableAccountsTypes(listOf(GOOGLE)).setAlwaysShowAccountPicker(true).build()
            try { accounts.launch(AccountPicker.newChooseAccountIntent(list)) } catch (e: Exception) { asked = null; call.fault(e) }
        }
    }

    private fun leaveOf(account: Account) {
        val what = AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(Drawer.LEAVE))).setAccount(account).build()
        Identity.getAuthorizationClient(activity).authorize(what)
            .addOnSuccessListener { r ->
                val page = r.pendingIntent
                if (r.hasResolution() && page != null) try { sheet.launch(IntentSenderRequest.Builder(page.intentSender).build()) } catch (e: Exception) { val call = asked; asked = null; call?.fault(e) }
                else { val call = asked; asked = null; call?.took(r) }
            }
            .addOnFailureListener { val call = asked; asked = null; call?.fault(it) }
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
    /** Google's library keeps a leave for its hour and would hand out the same one again, also when Google no longer takes it. Then nobody would ever get in. */
    private fun forget(t: String) { leave = null; try { GoogleAuthUtil.clearToken(context, t) } catch (_: Exception) { /* no connection, for one: the next try says so */ } }
    private fun PluginCall.within(work: (String) -> com.getcapacitor.JSObject) {
        val t = leave ?: return reject("leave", "leave")
        apart.execute { try { resolve(work(t)) } catch (e: Exception) { val why = Drawer.why(e); if (why == "leave") forget(t); reject(why, why) } }
    }

    private companion object { const val GOOGLE = "com.google" }
}
