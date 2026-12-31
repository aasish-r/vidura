package day.vidura.app

import android.app.ActivityManager
import android.app.PendingIntent
import android.app.StatusBarManager
import android.content.ComponentName
import android.content.Intent
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.service.quicksettings.TileService
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray

// The bridge to the page. Each method here is one line of `android.ts`, with the same name. Capacitor calls them on its own thread, not the screen's.

/** Answers with what `make` returns, or with the kind of the failure. Its text may hold private things and stays here. */
fun PluginCall.answer(make: () -> JSObject?) { try { val o = make(); if (o == null) resolve() else resolve(o) } catch (e: Exception) { failed(e) } }
fun PluginCall.failed(e: Throwable) = reject(e.javaClass.simpleName, e.javaClass.simpleName)
fun PluginCall.strings(name: String) = (getArray(name) ?: JSONArray()).strings()
fun json(vararg p: Pair<String, Any?>) = JSObject().apply { for ((k, v) in p) if (v != null) put(k, v) }

@CapacitorPlugin(name = "Shell")
class ShellPlugin : Plugin() {
    override fun load() {
        // Kept until the page listens. Android closes an app that lies in the background, and comes back to it with the link or the notice that was tapped before there is a page to hear of it: the app opened on the day, and the tap was lost.
        Opening.again = { notifyListeners("nudge", json("is" to "opened", "opened" to it), true) }
        Inbox.added = { notifyListeners("nudge", json("is" to "facts")) }
    }
    override fun handleOnDestroy() { Opening.again = null; Inbox.added = null }

    @PluginMethod
    fun start(call: PluginCall) = call.answer {
        val database = Secrets.database(context).base64()
        Inbox.prepare(context)
        json("opened" to Opening.take(), "facts" to Inbox.count(context), "database" to database)
    }

    /** The number of this app, as Android knows it. The page holds it against that of the newest one (docs/decisions/239). */
    @PluginMethod
    fun number(call: PluginCall) = call.resolve(json("number" to BuildConfig.VERSION_CODE))

    /** A secret goes on the clipboard marked as one, so that Android shows no preview of it, and is taken off again. */
    @PluginMethod
    fun copy(call: PluginCall) = call.answer { Guard.copy(activity, call.getString("secret")!!); null }

    /** Android's own sheet, with one sentence and one link. Where they go is picked there, and the app is not told. */
    @PluginMethod
    fun share(call: PluginCall) = call.answer {
        val words = "${call.getString("words")!!} ${call.getString("url")!!}"
        activity.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, words), null)); null
    }

    @PluginMethod
    fun tile(call: PluginCall) = call.resolve(json("tile" to if (Kept.of(context).getBoolean(SayTile.THERE, false)) "yes" else if (Build.VERSION.SDK_INT < 33) "cannot" else "ask"))
    @PluginMethod
    fun offerTile(call: PluginCall) {
        if (Build.VERSION.SDK_INT < 33) return call.resolve(json("tile" to "cannot"))
        val icon = Icon.createWithResource(context, R.drawable.ic_mark)
        context.getSystemService(StatusBarManager::class.java).requestAddTileService(ComponentName(context, SayTile::class.java), context.getString(R.string.tile), icon, context.mainExecutor) {
            call.resolve(json("tile" to when (it) {
                StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED, StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED -> "added"
                StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_NOT_ADDED -> "no"
                else -> "cannot"
            }))
        }
    }

    @PluginMethod
    fun settings(call: PluginCall) = call.answer {
        val ours = Uri.fromParts("package", context.packageName, null)
        val page = when (call.getString("of")) {
            "reminders" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
            "health" -> if (Build.VERSION.SDK_INT >= 34) Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS").putExtra(Intent.EXTRA_PACKAGE_NAME, context.packageName) else Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS")
            "screen" -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, ours)
            "links" -> Intent(Settings.ACTION_APP_OPEN_BY_DEFAULT_SETTINGS, ours)
            "over" -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, ours)
            else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, ours)
        }
        activity.startActivity(page); null
    }

    /** As if the app had just been installed. Android itself removes the files, the keys, the alarms and what is on the screen, so nothing can be missed here. It ends the app. */
    @PluginMethod
    fun forget(call: PluginCall) { if (!context.getSystemService(ActivityManager::class.java).clearApplicationUserData()) call.reject("refused", "refused") }
}

@CapacitorPlugin(name = "Inbox")
class InboxPlugin : Plugin() {
    @PluginMethod
    fun take(call: PluginCall) = call.answer { json("facts" to JSONArray(Inbox.take(context).map { it.toString() })) }
    @PluginMethod
    fun done(call: PluginCall) = call.answer { val ids = call.strings("ids").toSet(); Bell.filed(context, ids); Inbox.done(context, ids); null }
    @PluginMethod
    fun bytes(call: PluginCall) = call.answer { val (part, more) = Inbox.part(context, call.getString("id")!!, call.getInt("part")!!); json("data" to part?.base64(), "more" to more) }
}

/** "Say it", among the phone's quick settings. */
class SayTile : TileService() {
    override fun onTileAdded() = there(true)
    override fun onTileRemoved() = there(false)
    private fun there(yes: Boolean) = Kept.of(this).edit().putBoolean(THERE, yes).apply()
    override fun onClick() { if (isLocked) unlockAndRun(::open) else open() }
    private fun open() {
        val go = Opening.tile(this)
        if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, 0, go, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        else @Suppress("DEPRECATION", "StartActivityAndCollapseDeprecated") startActivityAndCollapse(go)
    }
    companion object { const val THERE = "tile" }
}
