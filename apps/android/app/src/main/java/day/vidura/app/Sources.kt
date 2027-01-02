package day.vidura.app

import android.Manifest
import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Process
import android.provider.CalendarContract
import android.provider.CalendarContract.Instances
import android.provider.Settings
import androidx.activity.result.ActivityResult
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.MenstruationFlowRecord
import androidx.health.connect.client.records.MenstruationPeriodRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import java.time.ZoneId
import java.time.ZoneOffset
import kotlin.reflect.KClass

/** Hands over what the phone knows, untouched. What it means is decided in packages/phone/src/readers.ts. Nothing is ever written. */
object Sources {
    val HEALTH: Map<String, List<KClass<out Record>>> = mapOf(
        "sleep" to listOf(SleepSessionRecord::class), "steps" to listOf(StepsRecord::class), "weight" to listOf(WeightRecord::class),
        "cycle" to listOf(MenstruationPeriodRecord::class, MenstruationFlowRecord::class), "exercise" to listOf(ExerciseSessionRecord::class),
    )
    private const val AHEAD = 90L
    private const val SCREEN_DAYS = 7   // Android itself forgets the single events after about a week

    fun needs(name: String): Set<String> = HEALTH.getValue(name).mapTo(HashSet()) { HealthPermission.getReadPermission(it) }
    fun healthThere(ctx: Context) = HealthConnectClient.getSdkStatus(ctx) == HealthConnectClient.SDK_AVAILABLE
    fun screenAllowed(ctx: Context) = ctx.getSystemService(AppOpsManager::class.java).unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName) == AppOpsManager.MODE_ALLOWED

    /** One text for the readers. A source without leave, or one that fails, is left out: the reader takes that as "not known".
     *  `refused` names those that Android's own service said no to. It may do so although the leave is given (issue 26), and then that is not "nothing there". */
    suspend fun raw(ctx: Context, names: Collection<String>, days: Int, asked: Boolean = false, anew: Boolean = false): String {
        val now = Instant.now(); val zone = ZoneId.systemDefault(); val today = LocalDate.now(zone)
        val dates = (days - 1L downTo 0L).map { today.minusDays(it) }
        fun LocalDate.start() = atStartOfDay(zone).toInstant()
        val from = dates.first().start()
        val out = JSONObject().put("now", now.toEpochMilli())
            .put("days", list(dates) { JSONObject().put("day", "$it").put("from", it.start().toEpochMilli()).put("to", it.plusDays(1).start().toEpochMilli()) })
        val refused = JSONArray()
        for (name in names) try {
            out.put(name, when (name) {
                "mail" -> Mail.read(ctx, asked, anew)
                "calendar" -> calendar(ctx, from.toEpochMilli(), today.plusDays(AHEAD).start().toEpochMilli())
                "screen" -> if (screenAllowed(ctx)) screen(ctx, maxOf(from, today.minusDays(SCREEN_DAYS.toLong()).start()).toEpochMilli(), now.toEpochMilli()) else null
                else -> if (healthThere(ctx)) health(HealthConnectClient.getOrCreate(ctx), name, from, now, dates, zone) else null
            })
        } catch (e: CancellationException) { throw e } catch (_: SecurityException) { refused.put(name) } catch (_: Exception) { }
        return out.put("refused", refused).toString()
    }

    private fun calendar(ctx: Context, from: Long, to: Long): JSONObject {
        val columns = arrayOf(Instances.EVENT_ID, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.TITLE, Instances.EVENT_LOCATION, Instances.CALENDAR_DISPLAY_NAME, Instances.STATUS, Instances.SELF_ATTENDEE_STATUS)
        val range = Instances.CONTENT_URI.buildUpon().let { ContentUris.appendId(it, from); ContentUris.appendId(it, to); it.build() }
        val rows = JSONArray()
        // Only the calendars that are switched on in the calendar app: those are the ones the person looks at.
        (ctx.contentResolver.query(range, columns, "${Instances.VISIBLE} = 1", null, "${Instances.BEGIN} ASC") ?: throw IllegalStateException()).use { c ->
            while (c.moveToNext()) rows.put(JSONObject()
                .put("id", "${c.getLong(0)}:${c.getLong(1)}").put("from", c.getLong(1)).put("to", c.getLong(2)).put("allDay", c.getInt(3) == 1)
                .put("title", c.getString(4).orEmpty()).put("place", c.getString(5).orEmpty()).put("calendar", c.getString(6).orEmpty())
                .put("gone", c.getInt(7) == Instances.STATUS_CANCELED || c.getInt(8) == CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED)
                .put("open", c.getInt(8) == CalendarContract.Attendees.ATTENDEE_STATUS_INVITED))
        }
        return JSONObject().put("from", from).put("to", to).put("rows", rows)
    }

    private suspend fun health(hc: HealthConnectClient, name: String, from: Instant, now: Instant, days: List<LocalDate>, zone: ZoneId): JSONArray {
        val range = TimeRangeFilter.between(from, now)
        suspend fun <T : Record> all(type: KClass<T>): List<T> = buildList { var page: String? = null; do { hc.readRecords(ReadRecordsRequest(type, range, pageToken = page)).let { addAll(it.records); page = it.pageToken } } while (page != null) }
        return when (name) {
            "sleep" -> list(all(SleepSessionRecord::class)) { s ->
                val awake = s.stages.filter { it.stage == SleepSessionRecord.STAGE_TYPE_AWAKE || it.stage == SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED || it.stage == SleepSessionRecord.STAGE_TYPE_OUT_OF_BED }
                span(s.startTime, s.endTime).put("awake", list(awake) { span(it.startTime, it.endTime) })
            }
            // Health Connect adds up the steps itself, because a phone and a watch both count the same ones.
            "steps" -> {
                val found = hc.aggregateGroupByPeriod(AggregateGroupByPeriodRequest(setOf(StepsRecord.COUNT_TOTAL), TimeRangeFilter.between(days.first().atStartOfDay(), days.last().plusDays(1).atStartOfDay()), Period.ofDays(1)))
                    .associate { it.startTime.toLocalDate() to it.result[StepsRecord.COUNT_TOTAL] }
                list(days) { JSONObject().put("day", "$it").put("steps", found[it] ?: JSONObject.NULL) }
            }
            "weight" -> list(all(WeightRecord::class)) { JSONObject().put("at", it.time.toEpochMilli()).put("grams", Math.round(it.weight.inGrams)) }
            "cycle" -> {
                fun day(t: Instant, o: ZoneOffset?) = t.atZone(o ?: zone).toLocalDate().toString()
                val periods = all(MenstruationPeriodRecord::class).map { day(it.startTime, it.startZoneOffset) to day(it.endTime.minusMillis(1), it.endZoneOffset) }
                val single = all(MenstruationFlowRecord::class).map { day(it.time, it.zoneOffset) }.map { it to it }
                list(periods + single) { (a, b) -> JSONObject().put("from", a).put("to", b) }
            }
            else -> list(all(ExerciseSessionRecord::class)) { span(it.startTime, it.endTime).put("type", it.exerciseType).put("title", it.title.orEmpty()) }
        }
    }

    private fun screen(ctx: Context, from: Long, to: Long): JSONObject {
        val found = ctx.getSystemService(UsageStatsManager::class.java).queryEvents(from, to); val e = UsageEvents.Event(); val rows = JSONArray(); val apps = LinkedHashSet<String>()
        while (found.getNextEvent(e)) if (e.eventType in WANTED) { rows.put(JSONObject().put("at", e.timeStamp).put("app", e.packageName.orEmpty()).put("kind", e.eventType)); e.packageName?.let(apps::add) }
        val pm = ctx.packageManager; val names = JSONObject(); val kinds = JSONObject()
        for (a in apps) runCatching { val i = pm.getApplicationInfo(a, 0); names.put(a, pm.getApplicationLabel(i).toString()); if (i.category != ApplicationInfo.CATEGORY_UNDEFINED) kinds.put(a, i.category) }
        val home = pm.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY).map { it.activityInfo.packageName }
        return JSONObject().put("home", JSONArray(home)).put("names", names).put("kinds", kinds).put("events", rows)
    }
    private val WANTED = setOf(UsageEvents.Event.ACTIVITY_RESUMED, UsageEvents.Event.ACTIVITY_PAUSED, UsageEvents.Event.ACTIVITY_STOPPED, UsageEvents.Event.SCREEN_NON_INTERACTIVE, UsageEvents.Event.DEVICE_SHUTDOWN)

    private fun span(a: Instant, b: Instant) = JSONObject().put("from", a.toEpochMilli()).put("to", b.toEpochMilli())
    private fun <T> list(all: List<T>, make: (T) -> JSONObject) = JSONArray(all.map(make))
}

@CapacitorPlugin(name = "Sources", permissions = [Permission(alias = "calendar", strings = [Manifest.permission.READ_CALENDAR])])
class SourcesPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var healthSheet: ActivityResultLauncher<Set<String>>
    private var waiting: PluginCall? = null
    private lateinit var mailSheet: ActivityResultLauncher<IntentSenderRequest>
    private var mailClosed: CompletableDeferred<ActivityResult>? = null

    override fun load() {
        healthSheet = bridge.registerForActivityResult(PermissionController.createRequestPermissionResultContract()) { waiting?.let(::leave); waiting = null }
        mailSheet = bridge.registerForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { mailClosed?.complete(it); mailClosed = null }
    }
    override fun handleOnDestroy() = scope.cancel()

    @PluginMethod
    fun leave(call: PluginCall) = leave(call, null)
    /** `asked`: what became of Google's page for mail, when it was open just now. */
    private fun leave(call: PluginCall, asked: String?) {
        scope.launch {
            try {
                val given = if (Sources.healthThere(context)) HealthConnectClient.getOrCreate(context).permissionController.getGrantedPermissions() else emptySet()
                val out = json("calendar" to if (granted(Manifest.permission.READ_CALENDAR)) "yes" else mayAsk(Manifest.permission.READ_CALENDAR), "screen" to if (Sources.screenAllowed(context)) "yes" else "ask")
                for (n in Sources.HEALTH.keys) out.put(n, when {
                    given.containsAll(Sources.needs(n)) -> "yes"
                    HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_UNAVAILABLE -> "cannot"
                    Kept.of(context).getBoolean("asked:$n", false) -> "no"
                    else -> "ask"
                })
                // Google is asked about mail only for somebody who wants it read.
                out.put("mail", if ("mail" in Follow.names(context) || "mail" in call.strings("names")) Mail.leave(context) else "ask")
                if (asked != null) out.put("mailAsked", asked)
                call.resolve(out)
            } catch (e: Exception) { call.failed(e) }
        }
    }

    /** One question at a time: a page of the settings for screen time, Android's own question for the calendar, Health Connect's for the rest. */
    @PluginMethod
    fun ask(call: PluginCall) {
        val names = call.strings("names")
        when {
            "screen" in names -> { runCatching { activity.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS, Uri.fromParts("package", context.packageName, null))) }; leave(call) }
            "mail" in names -> scope.launch { val closed = CompletableDeferred<ActivityResult>(); mailClosed = closed; leave(call, Mail.show(activity, mailSheet, closed)) }
            "calendar" in names && !granted(Manifest.permission.READ_CALENDAR) -> { asked(Manifest.permission.READ_CALENDAR); requestPermissionForAlias("calendar", call, "calendarAnswered") }
            else -> askHealth(call)
        }
    }
    @PermissionCallback
    fun calendarAnswered(call: PluginCall) = askHealth(call)

    private fun askHealth(call: PluginCall) {
        val names = call.strings("names").filter { it in Sources.HEALTH }
        if (names.isEmpty()) return leave(call)
        // On Android 12 and 13 Health Connect is an app of its own, and may first have to be installed.
        if (!Sources.healthThere(context)) { runCatching { activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.apps.healthdata"))) }; return leave(call) }
        val background = HealthConnectClient.getOrCreate(context).features.getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_IN_BACKGROUND) == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE
        Kept.of(context).edit().apply { for (n in names) putBoolean("asked:$n", true) }.apply()
        waiting = call
        healthSheet.launch(names.flatMapTo(HashSet()) { Sources.needs(it) } + if (background) setOf(HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND) else emptySet())
    }

    @PluginMethod
    fun read(call: PluginCall) { scope.launch { try { val raw = try { Sources.raw(context, call.strings("names"), call.getInt("days")!!.coerceIn(1, 30), call.getBoolean("asked", false)!!, call.getBoolean("anew", false)!!) } finally { Follow.goOn(context) }; call.resolve(json("raw" to raw)) } catch (e: Exception) { call.failed(e) } } }
    /** A stretch of the past year of a mailbox. Nothing, when there is no line, no leave or no engine. */
    @PluginMethod
    fun past(call: PluginCall) { scope.launch { try { call.resolve(json("body" to Mail.past(context, JSONObject(call.getString("since")!!))?.toString())) } catch (e: Exception) { call.failed(e) } } }
    /** One mail to look at, by Google's number of it. */
    @PluginMethod
    fun look(call: PluginCall) { scope.launch { try { call.resolve(JSObject.fromJSONObject(Mail.look(context, call.getString("id")!!))) } catch (e: Exception) { call.failed(e) } } }
    @PluginMethod
    fun follow(call: PluginCall) { scope.launch { try { val names = call.strings("names").toSet(); val stopped = "mail" in Follow.names(context) && "mail" !in names; Follow.set(context, names); if (stopped) { Follow.done(context); call.resolve(json("mailGone" to Mail.stop(context))) } else call.resolve() } catch (e: Exception) { call.failed(e) } } }
}
