package day.vidura.look

import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.BatteryManager
import android.os.Bundle
import android.os.PowerManager
import android.os.Process
import android.os.SystemClock
import android.widget.TextView
import androidx.javascriptengine.JavaScriptSandbox
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread

/** One line for each look, in a file of the app: when, in which of Android's drawers, asleep or not, how many groups answered, how long, and how much of the processor. */
object Look {
    fun file(ctx: Context) = File(ctx.filesDir, "looks.txt")
    private fun kept(ctx: Context) = ctx.getSharedPreferences("look", Context.MODE_PRIVATE)
    fun begin(ctx: Context, url: String, groups: Int, minutes: Long) {
        kept(ctx).edit().putString("url", url).putInt("groups", groups).commit()
        val often = PeriodicWorkRequestBuilder<LookWorker>(minutes, TimeUnit.MINUTES).setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("look", ExistingPeriodicWorkPolicy.CANCEL_AND_REENQUEUE, often)
    }
    /** The other way: an alarm that Android lets through while it sleeps, each one setting the next. */
    fun alarm(ctx: Context, minutes: Long) = ctx.getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + minutes * 60_000,
        PendingIntent.getBroadcast(ctx, 1, Intent(ctx, Rings::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    fun alarmed(ctx: Context, url: String, groups: Int) { kept(ctx).edit().putString("url", url).putInt("groups", groups).commit(); alarm(ctx, 30) }
    fun write(ctx: Context, what: String) = synchronized(this) { file(ctx).appendText("$what\n") }

    fun now(ctx: Context, from: String) {
        val url = kept(ctx).getString("url", null) ?: return; val groups = kept(ctx).getInt("groups", 1)
        val power = ctx.getSystemService(PowerManager::class.java); val began = SystemClock.elapsedRealtime(); val cpu = Process.getElapsedCpuTime(); var good = 0; var bytes = 0; var why = ""
        for (n in 1..groups) try {
            val c = URL("$url${if (url.contains("?")) "&" else "?"}g=$n").openConnection() as HttpURLConnection; c.connectTimeout = 15_000; c.readTimeout = 15_000; c.useCaches = false
            bytes += c.inputStream.use { it.readBytes().size }; good++
        } catch (e: Exception) { why = e.javaClass.simpleName }
        write(ctx, listOf("look", from, System.currentTimeMillis(), SystemClock.elapsedRealtime(), "drawer=${ctx.getSystemService(UsageStatsManager::class.java).appStandbyBucket}", "deep=${power.isDeviceIdleMode}", "light=${power.isDeviceLightIdleMode}",
            "awake=${power.isInteractive}", "good=$good/$groups", "bytes=$bytes", "ms=${SystemClock.elapsedRealtime() - began}", "cpu=${Process.getElapsedCpuTime() - cpu}", "battery=${ctx.getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER)}", why).joinToString(" ").trim())
    }

    /** What it costs to open boxes in Android's own small engine, which is a process apart: from nothing to the answer. */
    fun boxes(ctx: Context) {
        if (!JavaScriptSandbox.isSupported()) { write(ctx, "boxes none"); return }
        val script = ctx.assets.open("look.js").use { String(it.readBytes()) }
        for (n in listOf(1, 1, 1, 20, 200)) {
            val a = SystemClock.elapsedRealtime(); val cpu = Process.getElapsedCpuTime()
            JavaScriptSandbox.createConnectedInstanceAsync(ctx).get(30, TimeUnit.SECONDS).use { box ->
                val b = SystemClock.elapsedRealtime()
                box.createIsolate().use { js ->
                    js.evaluateJavaScriptAsync(script).get(30, TimeUnit.SECONDS); val c = SystemClock.elapsedRealtime()
                    val got = js.evaluateJavaScriptAsync("look($n)").get(60, TimeUnit.SECONDS); val d = SystemClock.elapsedRealtime()
                    write(ctx, "boxes n=$n opened=$got engine=${b - a} script=${c - b} work=${d - c} mine=${Process.getElapsedCpuTime() - cpu}")
                }
            }
        }
    }
}

class LookWorker(ctx: Context, p: WorkerParameters) : CoroutineWorker(ctx, p) {
    override suspend fun doWork(): Result { withContext(Dispatchers.IO) { Look.now(applicationContext, "work") }; return Result.success() }
}

class Rings : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) { Look.alarm(ctx, 30); val late = goAsync(); thread { try { Look.now(ctx, "alarm") } finally { late.finish() } } }
}

/** `am start -n <app>/day.vidura.look.Main --es url … --ei groups 5 --ei minutes 15`. Opened by hand it shows what was written down. */
class Main : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state); val say = TextView(this).apply { textSize = 12f; setPadding(40, 160, 40, 40) }; setContentView(say)
        val url = intent.getStringExtra("url")
        thread {
            if (url != null) { if (intent.getBooleanExtra("alarm", false)) Look.alarmed(this, url, 5) else Look.begin(this, url, intent.getIntExtra("groups", 5), intent.getIntExtra("minutes", 15).toLong()); for (i in 1..3) Look.now(this, "open"); if (intent.getBooleanExtra("boxes", false)) runCatching { Look.boxes(this) }.onFailure { Look.write(this, "boxes ${it.javaClass.simpleName} ${it.message}") }; Look.write(this, "ready") }
            val all = Look.file(this).takeIf { it.exists() }?.readLines().orEmpty(); runOnUiThread { say.text = "${all.count { it.startsWith("look work") || it.startsWith("look alarm") }} looks while closed\n\n" + all.takeLast(40).joinToString("\n") }
        }
    }
}
