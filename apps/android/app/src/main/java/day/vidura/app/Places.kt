package day.vidura.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.location.LocationRequest
import android.os.Handler
import android.os.Looper
import android.os.UserManager
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.GoogleApiAvailabilityLight
import com.google.android.gms.location.Geofence
import com.google.android.gms.location.GeofencingEvent
import com.google.android.gms.location.GeofencingRequest
import com.google.android.gms.location.LocationServices
import com.google.android.gms.tasks.Task
import org.json.JSONObject
import java.io.File
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.roundToLong

/**
 * Watches the circles that `Near` says are needed, and calls their rings early. Nothing here may stop a ring: `Bell` has set the hour before this is asked,
 * and whatever fails here costs only the place.
 *
 * Where the places are lies in a file of its own, in the storage that opens with the first unlock after a restart. Until then nobody is watched and the hours ring.
 * Google's service is handed a position, a radius and a word made by chance. No position, no place and nobody's coming or going stands in a log.
 */
object Places {
    private fun file(ctx: Context) = File(ctx.filesDir, "near")
    private fun opened(ctx: Context) = ctx.getSystemService(UserManager::class.java).isUserUnlocked
    private fun read(ctx: Context) = runCatching { Near.of(String(Locks.unlock(Locks.Name.NEAR, file(ctx).readBytes()))) }.getOrDefault(Near())

    /** All the time, and precisely: anything less notices nothing while the app is closed. */
    fun may(ctx: Context) = listOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_BACKGROUND_LOCATION).all { ctx.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }

    /** The core's list, whole. None: every circle is taken away, and the file with it. */
    @Synchronized
    fun set(ctx: Context, places: JSONObject?) {
        if (!opened(ctx) || (places == null && !file(ctx).exists())) return
        val now = System.currentTimeMillis()
        keep(ctx, read(ctx).replaced(places?.let(Near::circles).orEmpty(), places?.let(Near::early).orEmpty(), Bell.rings(ctx), now), now, anew = true)
        look(ctx)
    }

    /**
     * Said while out, "when I get home" needs to be known as out. Google's service says where somebody is when it next hears a position, and that may be at home already: then they would count as there all along, and coming back would ring nothing.
     * So the phone is asked once, while the sentence is fresh. Only a clear "elsewhere" counts, whether they are there is left to the circle, and the position is forgotten with this call.
     */
    private fun look(ctx: Context) {
        if (!may(ctx) || !file(ctx).exists() || read(ctx).unknown(Bell.rings(ctx), System.currentTimeMillis()).isEmpty()) return
        position(ctx) { at -> if (at != null) runCatching { out(ctx, at) } }
    }
    @Synchronized
    private fun out(ctx: Context, at: Location) {
        if (!opened(ctx) || !file(ctx).exists()) return
        val now = System.currentTimeMillis(); val rings = Bell.rings(ctx); var near = read(ctx)
        val far = near.unknown(rings, now).filter { c -> Near.isOut(FloatArray(1).also { Location.distanceBetween(at.latitude, at.longitude, c.lat / DEGREE, c.lon / DEGREE, it) }[0], c, at.accuracy) }
        for (c in far) near = near.sign(c.id, false, rings, now).near
        if (far.isNotEmpty()) act(ctx, Near.Step(near), now, anew = false)
    }

    /** One position, asked of the phone and of nobody else. Nothing when it takes too long or is not sure enough to draw a circle around. */
    fun position(ctx: Context, then: (Location?) -> Unit) {
        val by = ctx.getSystemService(LocationManager::class.java)
        val from = listOf(LocationManager.FUSED_PROVIDER, LocationManager.GPS_PROVIDER).firstOrNull { it in by.allProviders && by.isProviderEnabled(it) } ?: return then(null)
        try {
            @SuppressLint("MissingPermission")   // both who ask have looked
            by.getCurrentLocation(from, LocationRequest.Builder(0).setQuality(LocationRequest.QUALITY_HIGH_ACCURACY).setDurationMillis(WAIT).build(), null, ctx.mainExecutor) { at: Location? -> then(at?.takeIf { it.hasAccuracy() && it.accuracy <= SURE }) }
        } catch (_: Exception) { then(null) }   // its text may name a position
    }

    /** After anything that rang, was answered or restarted. `anew`: Android may have forgotten the circles. */
    @Synchronized
    fun wake(ctx: Context, anew: Boolean = false, restarted: Boolean = false): Task<*>? {
        if (!opened(ctx) || !file(ctx).exists()) return null
        val now = System.currentTimeMillis(); val near = read(ctx).let { if (restarted) it.restarted() else it }
        return act(ctx, near.settled(Bell.rings(ctx), now), now, anew)
    }

    @Synchronized
    fun sign(ctx: Context, handles: Collection<String>, inside: Boolean) {
        if (!opened(ctx) || !file(ctx).exists()) return
        val now = System.currentTimeMillis(); var near = read(ctx); val call = ArrayList<Early>(); val rings = Bell.rings(ctx)
        // A word that we did not give, or for a circle that is gone, means nothing.
        for (id in near.handles.filterValues(handles::contains).keys) near.sign(id, inside, rings, now).let { near = it.near; call += it.call }
        act(ctx, Near.Step(near, call), now, anew = false)
    }

    /** Location was switched off, and Android has dropped every circle, or Google's service took none. They are set again the next time anything wakes us. */
    @Synchronized
    fun lost(ctx: Context) { if (opened(ctx) && file(ctx).exists()) file(ctx).writeWhole(Locks.lock(Locks.Name.NEAR, read(ctx).refused().json().toByteArray())) }

    private fun act(ctx: Context, step: Near.Step, now: Long, anew: Boolean): Task<*>? {
        if (step.call.isNotEmpty()) Bell.early(ctx, step.call)
        return keep(ctx, step.near.tidy(Bell.rings(ctx), now), now, anew)
    }

    /** Writes what is known, and gives Android exactly the circles that are needed. A circle outlives neither its reminder nor the leave. */
    private fun keep(ctx: Context, near: Near, now: Long, anew: Boolean): Task<*>? {
        val rings = Bell.rings(ctx); val needed = near.needed(rings, now); val may = may(ctx); val before = read(ctx).handles
        val next = if (may) near.copy(handles = needed.associate { it.id to (near.handles[it.id] ?: UUID.randomUUID().toString()) }) else near.blind()
        if (needed.isEmpty()) { file(ctx).delete(); Locks.remove(Locks.Name.NEAR) } else file(ctx).writeWhole(Locks.lock(Locks.Name.NEAR, next.json().toByteArray()))
        arm(ctx, if (needed.isEmpty() || !may) null else next.next(rings, now))
        val gone = before.values - next.handles.values.toSet(); val watcher = LocationServices.getGeofencingClient(ctx)
        if (next.handles.isEmpty()) watcher.removeGeofences(told(ctx)) else if (gone.isNotEmpty()) watcher.removeGeofences(gone)
        // Android forgets them by itself when the last ring that needs one could not be shown any more.
        val until = rings.entries.filter { e -> near.early.any { it.entry == e.id } }.maxOfOrNull { it.until } ?: return null
        val add = needed.filter { c -> next.handles[c.id]?.let { anew || it !in before.values } == true }; if (add.isEmpty() || until <= now) return null
        @SuppressLint("MissingPermission")   // looked at above: without the leave there are no handles, and nothing to add
        return watcher.addGeofences(GeofencingRequest.Builder().setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER or GeofencingRequest.INITIAL_TRIGGER_EXIT).addGeofences(add.map { c ->
            Geofence.Builder().setRequestId(next.handles.getValue(c.id)).setCircularRegion(c.lat / DEGREE, c.lon / DEGREE, c.metres.toFloat()).setExpirationDuration(until - now)
                .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER or Geofence.GEOFENCE_TRANSITION_EXIT).setNotificationResponsiveness(SOON).build()
        }).build(), told(ctx)).addOnCompleteListener { done ->
            // Refused: Google's service says so while it starts, and for as long as its location accuracy is switched off. Then no circle stands, and it is tried again in five minutes, or earlier when anything else wakes us.
            if (!done.isSuccessful) { lost(ctx); arm(ctx, System.currentTimeMillis() + AGAIN) }
            if (BuildConfig.DEBUG) Kept.of(ctx).edit().putString("circles", (done.exception as? ApiException)?.statusCode?.toString() ?: if (done.isSuccessful) "set" else "failed").apply()   // for device.ts: a number of Google's and nothing beside it
        }
    }

    /** Where Google's service answers. It has to be able to write into it what happened, so this one may be changed, and it names our own receiver, which no other app can reach. */
    private fun told(ctx: Context) = PendingIntent.getBroadcast(ctx, 3, Intent(ctx, PlaceReceiver::class.java).setAction(CROSSED), PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    private fun arm(ctx: Context, at: Long?) {
        val alarms = ctx.getSystemService(AlarmManager::class.java); val wake = PendingIntent.getBroadcast(ctx, 4, Intent(ctx, PlaceReceiver::class.java).setAction(LOOK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        when { at == null -> alarms.cancel(wake); alarms.canScheduleExactAlarms() -> alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake); else -> alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, wake) }
    }

    const val DEGREE = 100_000.0
    private const val SOON = 30_000
    private const val WAIT = 20_000L
    private const val SURE = 100f
    private const val AGAIN = 5 * 60_000L
    const val CROSSED = "day.vidura.app.CROSSED"
    const val LOOK = "day.vidura.app.LOOK"
}

/** Android may end us as soon as a receiver is done, and Google's service needs a moment to take the circles. Eight seconds at most: after ten Android ends us itself. */
fun BroadcastReceiver.waitFor(task: Task<*>?) {
    if (task == null) return
    val more = goAsync(); val once = AtomicBoolean(); val end = { if (once.compareAndSet(false, true)) more.finish() }
    task.addOnCompleteListener { end() }; Handler(Looper.getMainLooper()).postDelayed(end, 8000)
}

/** A circle was crossed, or something has lasted long enough. Before the first unlock Android does not call this one. */
class PlaceReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        runCatching {
            if (intent.action == Places.LOOK) { waitFor(Places.wake(ctx)); return }
            val event = GeofencingEvent.fromIntent(intent) ?: return; if (event.hasError()) return Places.lost(ctx)
            val inside = when (event.geofenceTransition) { Geofence.GEOFENCE_TRANSITION_ENTER -> true; Geofence.GEOFENCE_TRANSITION_EXIT -> false; else -> return }
            Places.sign(ctx, event.triggeringGeofences.orEmpty().map { it.requestId }, inside)
        }
    }
}

@CapacitorPlugin(name = "Places", permissions = [
    Permission(alias = "here", strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION]),
    Permission(alias = "always", strings = [Manifest.permission.ACCESS_BACKGROUND_LOCATION]),
])
class PlacesPlugin : Plugin() {
    @PluginMethod
    fun leave(call: PluginCall) = call.resolve(json("leave" to state()))
    private fun state() = when {
        GoogleApiAvailabilityLight.getInstance().isGooglePlayServicesAvailable(context) != ConnectionResult.SUCCESS -> "cannot"
        !granted(Manifest.permission.ACCESS_FINE_LOCATION) -> mayAsk(Manifest.permission.ACCESS_FINE_LOCATION)
        !granted(Manifest.permission.ACCESS_BACKGROUND_LOCATION) -> mayAsk(Manifest.permission.ACCESS_BACKGROUND_LOCATION)
        else -> "yes"
    }

    /** Two questions, because Android answers none when they come together: here and precisely, and then all the time. The second is a page of the settings. */
    @PluginMethod
    fun ask(call: PluginCall) {
        if (state() != "ask") return leave(call)
        if (granted(Manifest.permission.ACCESS_FINE_LOCATION)) return always(call)
        asked(Manifest.permission.ACCESS_FINE_LOCATION); requestPermissionForAlias("here", call, "here")
    }
    @PermissionCallback
    fun here(call: PluginCall) = if (granted(Manifest.permission.ACCESS_FINE_LOCATION) && !granted(Manifest.permission.ACCESS_BACKGROUND_LOCATION)) always(call) else leave(call)
    private fun always(call: PluginCall) { asked(Manifest.permission.ACCESS_BACKGROUND_LOCATION); requestPermissionForAlias("always", call, "allDay") }
    @PermissionCallback
    fun allDay(call: PluginCall) = leave(call)

    /** One position, for "I am there now". It is not kept here. */
    @PluginMethod
    fun now(call: PluginCall) {
        if (!granted(Manifest.permission.ACCESS_FINE_LOCATION)) return call.resolve(json())
        Places.position(context) { at -> if (at == null) call.resolve(json()) else call.resolve(json("lat" to (at.latitude * Places.DEGREE).roundToLong(), "lon" to (at.longitude * Places.DEGREE).roundToLong())) }
    }
}
