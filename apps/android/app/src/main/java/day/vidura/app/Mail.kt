package day.vidura.app

import android.app.Activity
import android.content.Context
import android.os.SystemClock
import androidx.activity.result.ActivityResult
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.javascriptengine.IsolateStartupParameters
import androidx.javascriptengine.JavaScriptIsolate
import androidx.javascriptengine.JavaScriptSandbox
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.Scope
import com.google.android.gms.tasks.Tasks
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.ExecutionException
import java.util.concurrent.TimeUnit
import javax.net.ssl.HttpsURLConnection

/**
 * Bank mail (docs/decisions/170). Kotlin asks Google for the leave and fetches what it is told to. What to ask for, whom to believe and what a mail says is decided in packages/money, which runs
 * apart from the app, with no network and no files. The leave lives for one reading: it is in no file, no log, no fact and no call to the page, and our server never sees it.
 */
object Mail {
    private const val LEAVE = "https://www.googleapis.com/auth/gmail.readonly"
    private const val GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me/"
    private const val REVOKE = "https://oauth2.googleapis.com/revoke"
    private const val LARGEST = 600_000; private const val REFUSAL = 16_384
    private const val AFTER = "mail.after"; private const val HAVE = "mail.have"; private const val READ = "mail.read"; private const val HARD = "mail.hard"
    private const val IDS = 3000
    private const val SOON = 15 * 60_000L
    /** Android ends work with no screen after ten minutes. A long mailbox takes several readings, and each goes on where the last one stopped. */
    private const val MOST = 8 * 60_000L
    private val one = Mutex()

    private fun ask(ctx: Context): AuthorizationResult = try { Tasks.await(Identity.getAuthorizationClient(ctx).authorize(AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(LEAVE))).build()), 30, TimeUnit.SECONDS) } catch (e: ExecutionException) { throw e.cause ?: e }

    /** yes, ask, or cannot: no Google on this phone, or an app that Google does not know. Asked only of somebody who wants mail read. */
    fun leave(ctx: Context): String = try { if (ask(ctx).hasResolution()) "ask" else "yes" } catch (_: ApiException) { "cannot" } catch (_: Exception) { "ask" }

    /** Google's own page. What the person says there is learned by asking once more, and not from the answer that comes back. */
    suspend fun show(activity: Activity, sheet: ActivityResultLauncher<IntentSenderRequest>, closed: CompletableDeferred<ActivityResult>) {
        val got = withContext(Dispatchers.IO) { ask(activity) }; val page = got.pendingIntent
        if (!got.hasResolution() || page == null) return
        withContext(Dispatchers.Main) { sheet.launch(IntentSenderRequest.Builder(page.intentSender).build()) }
        closed.await()
    }

    /** One reading, as the fact's body. null: nothing can be said, because the phone has no line or no engine to read with. `now`: also when the last one was a moment ago. */
    suspend fun read(ctx: Context, now: Boolean): JSONObject? = one.withLock { withContext(Dispatchers.IO) {
        val kept = Kept.of(ctx); val from = System.currentTimeMillis()
        if (!now && from - kept.getLong(READ, 0) in 0 until SOON) return@withContext nothing(from, "all")
        val got = try { ask(ctx) } catch (_: Exception) { return@withContext null }
        val token = if (got.hasResolution()) null else got.accessToken
        if (token == null) return@withContext nothing(from, "ended")
        if (!JavaScriptSandbox.isSupported()) return@withContext null
        val have = kept.getStringSet(HAVE, null).orEmpty()
        val since = JSONObject().put("have", JSONArray(have)).put("hard", JSONArray(kept.getStringSet(HARD, null).orEmpty())).apply { kept.getLong(AFTER, 0).let { if (it > 0) put("after", it) } }
        fun keep(body: JSONObject) = kept.edit().apply {
            // One that ran out of time goes on as soon as somebody looks again.
            putLong(READ, if (body.optString("why") == "time") 0 else from); putStringSet(HAVE, (body.getJSONArray("seen").strings() + have).take(IDS).toSet()); putStringSet(HARD, body.optJSONArray("failed")?.strings().orEmpty().toSet())
            // A day over: a mail may be on its way for hours.
            if (body.getString("end") == "all") putLong(AFTER, from / 1000 - 86_400)
        }.commit()
        // Android takes the work away in the middle: nobody waits for the answer any more, so what was read goes to the inbox by itself.
        fun cut(left: JSONObject) { if (left.getJSONArray("seen").length() > 0) { Inbox.add(ctx, Inbox.fact("mail", "read", left.put("from", from), "mail:$from", from)); keep(left) } }
        val body = steps(ctx, since, token, ::cut).put("from", from)
        keep(body)
        body
    } }
    private fun nothing(from: Long, end: String) = JSONObject().put("from", from).put("facts", JSONArray()).put("seen", JSONArray()).put("opened", 0).put("others", 0).put("end", end)

    /** The rules say what to ask next and when, and get the answers, until they are done or the time is over. `cut`: what was read when the work was taken away. */
    private suspend fun steps(ctx: Context, since: JSONObject, token: String, cut: (JSONObject) -> Unit): JSONObject {
        val until = SystemClock.elapsedRealtime() + MOST
        val script = ctx.assets.open("mail.js").use { String(it.readBytes()) }
        JavaScriptSandbox.createConnectedInstanceAsync(ctx).get(30, TimeUnit.SECONDS).use { box ->
            if (!box.isFeatureSupported(JavaScriptSandbox.JS_FEATURE_EVALUATE_WITHOUT_TRANSACTION_LIMIT)) throw IOException("this engine takes no whole mail")
            val limits = IsolateStartupParameters().apply { if (box.isFeatureSupported(JavaScriptSandbox.JS_FEATURE_ISOLATE_MAX_HEAP_SIZE)) maxHeapSizeBytes = 128L shl 20 }
            box.createIsolate(limits).use { js ->
                js.run(script)
                try {
                    var step = JSONObject(js.run("mailStart(${JSONObject.quote(since.toString())}, ${SystemClock.elapsedRealtime()})"))
                    while (!step.has("done")) {
                        // How long to wait is part of the rules: Google counts what is asked in a minute.
                        val wait = step.optLong("wait"); if (SystemClock.elapsedRealtime() + wait > until) return JSONObject(js.run("mailStop()")); if (wait > 0) delay(wait)
                        val paths = step.getJSONArray("ask").strings()
                        val answers = coroutineScope { paths.map { p -> async(Dispatchers.IO) { get(p, token) } }.awaitAll() }
                        step = JSONObject(js.run("mailNext(${JSONObject.quote(JSONArray(answers).toString())}, ${SystemClock.elapsedRealtime()})"))
                    }
                    return step.getJSONObject("done")
                } catch (e: CancellationException) { runCatching { cut(JSONObject(js.run("mailStop()"))) }; throw e }
            }
        }
    }
    private fun JavaScriptIsolate.run(code: String): String = evaluateJavaScriptAsync(code).get(60, TimeUnit.SECONDS)

    /** The rules may name only what lies below one mailbox, to look at. */
    fun allowed(path: String): Boolean = Regex("""(profile|messages(/[A-Za-z0-9_-]{1,64})?)(\?[A-Za-z0-9_=&%.,/()*!~'-]*)?""").matches(path)

    private fun get(path: String, token: String): JSONObject {
        if (!allowed(path)) return answer(400)
        val c = URL(GMAIL + path).openConnection() as HttpsURLConnection
        return try {
            c.connectTimeout = 20_000; c.readTimeout = 30_000; c.instanceFollowRedirects = false; c.useCaches = false; c.setRequestProperty("Authorization", "Bearer $token")
            val status = c.responseCode
            // Of a no the rules look at one word, which says whether it was too fast or a real no.
            if (status != 200) return answer(status).apply { runCatching { put("body", JSONObject(String(c.errorStream.use { it.upTo(REFUSAL) }))) } }
            val bytes = c.inputStream.use { it.upTo(LARGEST) }
            if (bytes.size > LARGEST) answer(413) else answer(200).put("body", JSONObject(String(bytes)))
        } catch (_: Exception) { answer(0) } finally { c.disconnect() }
    }
    /** All of it, or a little more than `most`, which says that it was longer. */
    private fun InputStream.upTo(most: Int): ByteArray { val out = ByteArrayOutputStream(); val b = ByteArray(16_384); while (out.size() <= most) { val n = read(b); if (n < 0) break; out.write(b, 0, n) }; return out.toByteArray() }
    private fun answer(status: Int) = JSONObject().put("status", status)

    /** The person stopped it. Google takes the leave back, and what was kept about the mailbox goes. false: Google did not say so. */
    suspend fun stop(ctx: Context): Boolean = one.withLock { withContext(Dispatchers.IO) {
        Kept.of(ctx).edit().remove(AFTER).remove(HAVE).remove(HARD).remove(READ).commit()
        val token = try { ask(ctx).let { if (it.hasResolution()) null else it.accessToken } } catch (_: Exception) { return@withContext false } ?: return@withContext true
        val c = URL(REVOKE).openConnection() as HttpsURLConnection
        try {
            c.requestMethod = "POST"; c.doOutput = true; c.connectTimeout = 20_000; c.readTimeout = 30_000; c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded")
            c.outputStream.use { it.write("token=${URLEncoder.encode(token, "UTF-8")}".toByteArray()) }
            c.responseCode == 200
        } catch (_: Exception) { false } finally { c.disconnect() }
    } }
}
