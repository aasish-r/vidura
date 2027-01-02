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
import com.google.android.gms.auth.GoogleAuthUtil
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
    private const val LARGEST = 600_000; private const val REFUSAL = 16_384
    private const val AFTER = "mail.after"; private const val HAVE = "mail.have"; private const val READ = "mail.read"; private const val HARD = "mail.hard"; private const val LEFT = "mail.left"; private const val HAD = "mail.had"; private const val OWED = "mail.owed"; private const val SEEN_BY = "mail.eyes"
    /** Which reader looked at the mails that are remembered: `EYES` in packages/money. When it has learned, all of them are looked at once more; what stands already makes no second entry. */
    private const val EYES = 3
    private const val IDS = 3000
    private const val SOON = 15 * 60_000L
    /** Mails in one piece, as in a browser (`PIECE` in packages/money): about a minute, so that is the most that has to be read again when Android ends the app without a word. */
    private const val PIECE = 50
    /** The inbox is emptied by the time of each fact. The pieces come before the end of the same reading, whose time is a little earlier than `from`. */
    private const val BEFORE = 100_000L
    /** Android ends work with no screen after ten minutes. A long mailbox takes several readings, and each goes on where the last one stopped. */
    private const val MOST = 8 * 60_000L
    private val one = Mutex()
    private val google = MailLeave(BuildConfig.MAIL_PROJECT)
    /** An invented mailbox for our own tests on an emulator, where no Google account is. Only the debug build looks at it, and only code of the app itself can set it. */
    @Volatile internal var played: ((String) -> JSONObject)? = null
    private fun played() = if (BuildConfig.DEBUG) played else null
    /** And an invented Google beside it. `leave`: yes, ask, cannot or offline. `page`: what becomes of its page, which may change `leave`. */
    internal class Invented(@Volatile var leave: String, val page: Invented.() -> String = { "closed" })
    @Volatile internal var invented: Invented? = null

    private fun ask(ctx: Context): AuthorizationResult = try { Tasks.await(Identity.getAuthorizationClient(ctx).authorize(AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(LEAVE))).build()), 30, TimeUnit.SECONDS) } catch (e: ExecutionException) { throw e.cause ?: e }

    /** The leave, if there is one and it is one for mail. One of another project is thrown away, or Google's library would hand it out for an hour after the app was moved. */
    private fun token(ctx: Context, again: Boolean = true): String? {
        if (played() != null) return when (invented?.leave ?: "yes") { "yes" -> "invented".also { given(ctx) }; "cannot" -> throw Unknown(); "offline" -> throw IOException("no line"); else -> null }
        val t = ask(ctx).let { if (it.hasResolution()) null else it.accessToken } ?: return null
        // One that is over may only have lain in Google's library for too long. With it thrown away the library asks Google itself, and only what that says is a yes or an end.
        return when (google.whose(t)) { MailLeave.Whose.MAIL -> t.also { given(ctx) }; MailLeave.Whose.GONE -> { forget(ctx, t); if (again) token(ctx, false) else null }; MailLeave.Whose.OTHER -> { forget(ctx, t); throw Unknown() } }
    }
    /** Google gave a leave for mail on this phone at least once since mail was switched on here. Only then can one end. A version before this one wrote no such line, but it remembered the mails that it had looked at. */
    private fun had(ctx: Context) = Kept.of(ctx).run { getBoolean(HAD, false) || contains(HAVE) }
    private fun given(ctx: Context) { if (!Kept.of(ctx).getBoolean(HAD, false)) Kept.of(ctx).edit().putBoolean(HAD, true).commit() }
    private fun forget(ctx: Context, t: String) { try { GoogleAuthUtil.clearToken(ctx, t) } catch (_: Exception) { /* it ends within the hour */ } }
    /** Google does not know this app for mail: it stands in no project of ours, or in the one of the way in. */
    private class Unknown : Exception()

    /** yes, ask, or cannot: no Google on this phone, or an app that Google does not know for mail. Without a line nobody knows, and what was given counts as given. Asked only of somebody who wants mail read. */
    fun leave(ctx: Context): String = try { if (token(ctx) == null) "ask" else "yes" } catch (_: Unknown) { "cannot" } catch (e: ApiException) { if (!MailSays.soon(e.statusCode)) "cannot" else unsure(ctx) } catch (_: Exception) { unsure(ctx) }
    private fun unsure(ctx: Context) = if (had(ctx)) "yes" else "ask"

    /** Google's own page, and what became of it (`MailSays.asked`). Whether it was a yes is learned by asking once more, and not from the answer that comes back. */
    suspend fun show(activity: Activity, sheet: ActivityResultLauncher<IntentSenderRequest>, closed: CompletableDeferred<ActivityResult>): String {
        var code: Int? = null; var back = false
        try {
            if (played() != null) { val g = invented; if (g != null && g.leave == "ask") return g.page(g) } else {
                val got = withContext(Dispatchers.IO) { ask(activity) }; val page = got.pendingIntent
                if (got.hasResolution() && page != null) {
                    withContext(Dispatchers.Main) { sheet.launch(IntentSenderRequest.Builder(page.intentSender).build()) }
                    val r = closed.await(); back = r.resultCode == Activity.RESULT_OK
                    if (r.data != null) try { Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(r.data) } catch (e: ApiException) { code = e.statusCode }
                }
            }
            return MailSays.asked(if (withContext(Dispatchers.IO) { token(activity) } == null) "ask" else "yes", back, code)
        } catch (e: CancellationException) { throw e } catch (_: Unknown) { return "cannot" } catch (e: ApiException) { return MailSays.asked("ask", false, e.statusCode) } catch (_: Exception) { return "failed" }
    }

    /** One reading, as the fact's body. null: nothing can be said, because the phone has no line or no engine to read with. `now`: also when the last one was a moment ago.
     *  `anew`: the records know of no mail that was read. It was stopped and connected again, and this phone never heard of the stop: what it remembers would leave out mails whose payments stand nowhere. Not while something still lies in the inbox. */
    suspend fun read(ctx: Context, now: Boolean, anew: Boolean = false): JSONObject? = one.withLock { withContext(Dispatchers.IO) {
        if (anew && Inbox.take(ctx).none { it.getString("source") == "mail" }) Kept.of(ctx).edit().remove(AFTER).remove(HAVE).remove(HARD).remove(READ).remove(OWED).commit()
        val kept = Kept.of(ctx); val from = System.currentTimeMillis()
        if (kept.getInt(SEEN_BY, 1) < EYES) { val had = had(ctx); kept.edit().remove(AFTER).remove(HAVE).remove(HARD).remove(READ).remove(OWED).putBoolean(HAD, had).putInt(SEEN_BY, EYES).commit() }
        if (!now && from - kept.getLong(READ, 0) in 0 until SOON) return@withContext nothing(from, "all").put("skipped", true)
        if (!JavaScriptSandbox.isSupported()) return@withContext null
        // An app that Google does not know for mail is no end of the leave, and neither is a line that is gone: nothing is said of it here, and the row says it (`leave`).
        val token = try { token(ctx) } catch (e: Exception) { unfinished(ctx, if (e is ApiException) MailSays.soon(e.statusCode) && had(ctx) else e !is Unknown); return@withContext null }
        // Mail is one switch for all devices, and a leave is one phone's own. So "switched on, and no leave" is an end only where there was one.
        if (token == null) { unfinished(ctx, false); return@withContext nothing(from, MailSays.none(had(ctx))) }
        unfinished(ctx, true)
        var have: List<String> = kept.getStringSet(HAVE, null).orEmpty().toList()
        val since = JSONObject().put("have", JSONArray(have)).put("hard", JSONArray(kept.getStringSet(HARD, null).orEmpty())).put("piece", PIECE).put("now", from / 1000).put("left", owed(ctx)).apply { kept.getLong(AFTER, 0).let { if (it > 0) put("after", it) } }
        fun keep(body: JSONObject) = kept.edit().apply {
            // One that did not come to its end goes on as soon as somebody looks again, and by itself when there is a line (`Follow.goOn`).
            val left = body.getString("end") == "later" && body.optString("why") !in listOf("some", "search") || body.optString("why") == "leave"
            have = (body.getJSONArray("seen").strings() + have).take(IDS); putBoolean(LEFT, left); putLong(READ, if (left) 0 else from); putStringSet(HAVE, have.toSet()); putStringSet(HARD, body.optJSONArray("failed")?.strings().orEmpty().toSet())
            // Whose mail Google would not search for, each from when on: the next reading asks for it again.
            putString(OWED, body.optJSONObject("left")?.toString())
            // A day over: a mail may be on its way for hours.
            if (body.getString("end") == "all") putLong(AFTER, from / 1000 - 86_400)
        }.commit()
        // A piece, or what was read when Android took the work away: it goes to the inbox by itself, each beside the others, and is remembered as read only once it lies there.
        var n = 0
        fun piece(left: JSONObject) { if (left.getJSONArray("seen").length() > 0) { Inbox.add(ctx, Inbox.fact("mail", "read", left.put("from", from), "mail:$from.${n++}", from - BEFORE + n)); keep(left) } }
        val body = steps(ctx, since, token, ::piece).put("from", from)
        keep(body)
        body
    } }
    /** Is there more to read, or was there no line? Then the phone goes on by itself. */
    fun unfinished(ctx: Context): Boolean = Kept.of(ctx).getBoolean(LEFT, false)
    private fun unfinished(ctx: Context, yes: Boolean) { Kept.of(ctx).edit().putBoolean(LEFT, yes).commit() }

    /** A stretch of the past year, asked for by the page, which knows how far back it came and files it (issue 186). Of it only what Google would not search for is remembered here. */
    suspend fun past(ctx: Context, since: JSONObject): JSONObject? = one.withLock { withContext(Dispatchers.IO) {
        if (!JavaScriptSandbox.isSupported()) return@withContext null
        val from = System.currentTimeMillis(); val token = try { token(ctx) } catch (_: Exception) { return@withContext null } ?: return@withContext null
        steps(ctx, since, token) {}.put("from", from).also { body ->
            // But for whose mail Google would not search for: the next reading asks for it from that day on.
            val left = body.optJSONObject("left") ?: return@also; val all = owed(ctx)
            for (d in left.keys()) all.put(d, if (all.optLong(d) > 0) minOf(all.getLong(d), left.getLong(d)) else left.getLong(d))
            Kept.of(ctx).edit().putString(OWED, all.toString()).commit()
        }
    } }
    /** One mail that was read before, for the person to look at. It goes to the page as Google sent it, and is kept nowhere. It does not wait for a long reading. `ask`: Google wants a yes first. 0: no line, or no answer. */
    suspend fun look(ctx: Context, id: String): JSONObject = withContext(Dispatchers.IO) {
        if (!Regex("[0-9a-f]{12,20}").matches(id)) return@withContext answer(400)
        val token = try { token(ctx) } catch (_: Unknown) { return@withContext JSONObject().put("leave", "cannot") } catch (_: Exception) { return@withContext answer(0) } ?: return@withContext JSONObject().put("leave", "ask")
        val got = get("messages/$id?format=full&fields=id,payload", token)
        answer(got.getInt("status")).apply { if (got.getInt("status") == 200) put("body", got.getJSONObject("body").toString()) }
    }
    private fun owed(ctx: Context) = JSONObject(Kept.of(ctx).getString(OWED, null) ?: "{}")
    private fun nothing(from: Long, end: String) = JSONObject().put("from", from).put("facts", JSONArray()).put("seen", JSONArray()).put("opened", 0).put("others", 0).put("end", end)

    /** The rules say what to ask next and when, and get the answers, until they are done or the time is over. `piece`: what was read since the last one, also when the work is taken away. */
    private suspend fun steps(ctx: Context, since: JSONObject, token: String, piece: (JSONObject) -> Unit): JSONObject {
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
                        step.optJSONObject("piece")?.let(piece)
                        // How long to wait is part of the rules: Google counts what is asked in a minute.
                        val wait = step.optLong("wait"); if (SystemClock.elapsedRealtime() + wait > until) return JSONObject(js.run("mailStop()")); if (wait > 0) delay(wait)
                        val paths = step.getJSONArray("ask").strings()
                        val answers = coroutineScope { paths.map { p -> async(Dispatchers.IO) { get(p, token) } }.awaitAll() }
                        step = JSONObject(js.run("mailNext(${JSONObject.quote(JSONArray(answers).toString())}, ${SystemClock.elapsedRealtime()})"))
                    }
                    return step.getJSONObject("done")
                } catch (e: CancellationException) { runCatching { piece(JSONObject(js.run("mailStop()"))) }; throw e }
            }
        }
    }
    private fun JavaScriptIsolate.run(code: String): String = evaluateJavaScriptAsync(code).get(60, TimeUnit.SECONDS)

    /** The rules may name only what lies below one mailbox, to look at. */
    fun allowed(path: String): Boolean = Regex("""(profile|messages(/[A-Za-z0-9_-]{1,64})?)(\?[A-Za-z0-9_=&%.,/()*!~'-]*)?""").matches(path)

    private fun get(path: String, token: String): JSONObject {
        if (!allowed(path)) return answer(400)
        played()?.let { return it(path) }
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

    /** The person stopped it. Google takes the leave back, and what was kept about the mailbox goes. false: Google did not say so. null: Google does not know this app for mail, so there was none to take back. */
    suspend fun stop(ctx: Context): Boolean? = one.withLock { withContext(Dispatchers.IO) {
        Kept.of(ctx).edit().remove(AFTER).remove(HAVE).remove(HARD).remove(READ).remove(LEFT).remove(HAD).remove(OWED).remove(SEEN_BY).commit()
        if (played() != null) return@withContext true
        try { val t = ask(ctx).let { if (it.hasResolution()) null else it.accessToken } ?: return@withContext true; google.giveBack(t).also { forget(ctx, t) } }
        catch (_: ApiException) { null } catch (_: Exception) { false }
    } }
}
