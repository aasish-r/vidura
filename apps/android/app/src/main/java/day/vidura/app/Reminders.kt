package day.vidura.app

import android.Manifest
import android.app.NotificationManager
import android.content.pm.PackageManager
import android.os.Build
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONObject
import kotlin.concurrent.thread

@CapacitorPlugin(name = "Reminders", permissions = [Permission(alias = "ring", strings = [Manifest.permission.POST_NOTIFICATIONS])])
class RemindersPlugin : Plugin() {
    @PluginMethod
    fun leave(call: PluginCall) = call.resolve(json("ring" to ring(), "exact" to Bell.mayBeExact(context)))
    private fun ring() = when {
        context.getSystemService(NotificationManager::class.java).areNotificationsEnabled() -> "yes"
        Build.VERSION.SDK_INT < 33 || granted(Manifest.permission.POST_NOTIFICATIONS) -> "no"   // the leave is there, and they were switched off in the settings
        else -> mayAsk(Manifest.permission.POST_NOTIFICATIONS)
    }

    @PluginMethod
    fun ask(call: PluginCall) {
        if (Build.VERSION.SDK_INT < 33 || ring() != "ask") return leave(call)
        asked(Manifest.permission.POST_NOTIFICATIONS); requestPermissionForAlias("ring", call, "answered")
    }
    /** What became due while there was no leave is shown now. */
    @PermissionCallback
    fun answered(call: PluginCall) { Bell.ring(context); leave(call) }

    /** Only when somebody asks what went wrong. */
    @PluginMethod
    fun notes(call: PluginCall) = call.answer { json("notes" to Notes.read(context).json()) }

    @PluginMethod
    fun set(call: PluginCall) = call.answer {
        val agenda = JSONObject(call.getString("agenda")!!); Bell.set(context, agenda)
        runCatching { Places.set(context, agenda.optJSONObject("places")) }; null   // the hours are set, whatever comes of the places
    }

    /** Where Google reaches this phone for the server with this key, and what locks a list for it. Without an address it is not woken, and looks by itself. */
    @PluginMethod
    fun reach(call: PluginCall) { thread { call.answer { val own = Elsewhere.pair(context); json("url" to Woken.place(context, call.getString("key")!!), "key" to own.key.base64(), "auth" to own.auth.base64()) } } }
    @PluginMethod
    fun look(call: PluginCall) = call.answer { Elsewhere.look(context, call.getString("token")); null }
}

// Android does not tell "never asked" from "said no for good". So we remember that we asked.
fun Plugin.granted(permission: String) = context.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED
fun Plugin.asked(permission: String) = Kept.of(context).edit().putBoolean("asked:$permission", true).apply()
fun Plugin.mayAsk(permission: String) = if (Kept.of(context).getBoolean("asked:$permission", false) && !activity.shouldShowRequestPermissionRationale(permission)) "no" else "ask"
