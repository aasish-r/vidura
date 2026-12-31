package day.vidura.app

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.Message
import android.os.Messenger
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit

/**
 * Where Google's service reaches this phone, for our own server alone (docs/decisions/235). It is asked by the same messages by which Chrome and UnifiedPush's embedded distributor (Apache 2.0) ask it:
 * with the public key of our server, and with no project, no account and no library of Google's. What comes is empty: it only says "look".
 */
object Woken {
    private const val SHORT = "vidura"
    const val NAME = "wp:$SHORT"
    private const val GOOGLE = "com.google.android.gms"
    private const val ASK = 1; private const val HEARD = 2; private const val TOOK = 3

    /** The address, or null where there is no Google, no connection, or no answer. `server`: our server's public key, in base64url. */
    fun place(ctx: Context, server: String): String? = runCatching {
        val said = talk(ctx, ASK, Bundle().apply { for ((k, v) in listOf("scope" to "GCM", "sender" to server, "subscription" to server, "X-subscription" to server, "subtype" to NAME, "X-subtype" to NAME, "kid" to "0:$SHORT")) putString(k, v) }, false)
        // "0:vidura:" and then the token, which has a colon of its own.
        said?.getBundle("data")?.getString("registration_id")?.removePrefix("0:$SHORT:")?.takeIf { Regex("[\\w:.-]{20,900}").matches(it) }?.let { "https://fcm.googleapis.com/fcm/send/$it" }
    }.getOrNull()

    /** The service is told that its message has come, as it asks for. Otherwise it may take this app for one that hears nothing. */
    fun heard(ctx: Context, intent: Intent) {
        val what = Bundle().apply { intent.getStringExtra("google.message_id")?.let { putString("google.message_id", it) }; if (intent.hasExtra("google.product_id")) putInt("google.product_id", intent.getIntExtra("google.product_id", 0)) }
        runCatching { talk(ctx, HEARD, Bundle(what).apply { putBoolean("supports_message_handled", true) }, true, 1); talk(ctx, TOOK, what, true, 1) }
    }

    /** One message to the service on this phone, and its answer. */
    private fun talk(ctx: Context, what: Int, data: Bundle, oneWay: Boolean, seconds: Long = 15): Bundle? {
        val answer = CompletableFuture<Bundle?>(); val there = Messenger(object : Handler(Looper.getMainLooper()) { override fun handleMessage(m: Message) { answer.complete(m.data.takeUnless { it.getBoolean("unsupported") }) } })
        val line = object : ServiceConnection {
            override fun onServiceConnected(name: ComponentName, binder: IBinder) {
                try { Messenger(binder).send(Message.obtain().apply { this.what = what; arg1 = 1; replyTo = there; this.data = Bundle().apply { putBoolean("oneWay", oneWay); putString("pkg", ctx.packageName); putBundle("data", data) } }) } catch (e: Exception) { answer.complete(null) }
            }
            override fun onServiceDisconnected(name: ComponentName) { answer.complete(null) }
            override fun onNullBinding(name: ComponentName) { answer.complete(null) }
        }
        try { if (!ctx.bindService(Intent("com.google.android.c2dm.intent.REGISTER").setPackage(GOOGLE), line, Context.BIND_AUTO_CREATE)) return null; return answer.get(seconds, TimeUnit.SECONDS) }
        finally { runCatching { ctx.unbindService(line) } }
    }
}
