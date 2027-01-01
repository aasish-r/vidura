package day.vidura.app

import android.app.Activity
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.widget.Toast
import androidx.core.content.IntentCompat
import com.getcapacitor.JSObject
import org.json.JSONObject
import java.io.IOException
import java.util.UUID
import kotlin.concurrent.thread

/** How the app came to be open: by hand, from the tile, from a reminder, from another app or from a link. The page asks for it once. */
object Opening {
    private const val BY = "by"
    private const val PROOF = "proof"
    private const val MOST = 25L shl 20
    private var last: JSObject? = null
    /** Told when the app is opened again while its page is there. */
    @Volatile var again: ((JSObject) -> Unit)? = null

    @Synchronized fun take(): JSObject = (last ?: by("person")).also { last = null }
    private fun by(what: String) = JSObject().put(BY, what)

    /** Any app may start our first screen. Only ours can say "the tile was pressed", because that turns on the microphone. */
    @Synchronized
    private fun proof(ctx: Context) = Kept.of(ctx).run { getString(PROOF, null) ?: UUID.randomUUID().toString().also { edit().putString(PROOF, it).commit() } }
    private fun ours(ctx: Context, by: String) = Intent(ctx, MainActivity::class.java).setAction("day.vidura.app.$by").putExtra(BY, by)

    fun tile(ctx: Context): Intent = ours(ctx, "listen").putExtra(PROOF, proof(ctx)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    /** Made before the first unlock too, when the proof cannot be read. It is not needed here: this opens a page and nothing more. */
    fun reminder(ctx: Context, r: Ring): PendingIntent = PendingIntent.getActivity(
        ctx, 0, ours(ctx, "reminder").setData(Uri.fromParts("ring", r.id, null)).putExtra("entry", r.id).putExtra("go", r.go), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    /** Something in a group. It opens that group's page, and nothing more. */
    fun news(ctx: Context, id: String, go: String): PendingIntent = PendingIntent.getActivity(
        ctx, 0, ours(ctx, "reminder").setData(Uri.fromParts("group", id, null)).putExtra("entry", "").putExtra("go", go), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    /** The day, where the focus stands. */
    fun focus(ctx: Context): PendingIntent = PendingIntent.getActivity(ctx, 0, ours(ctx, "person").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    /** What somebody wrote during a focus and should not be left alone with. It is handed over in memory and stands in no intent, and Vidura answers it as if it had been said there. */
    private var alone: String? = null
    /** Null: it has been taken over. */
    @Synchronized fun left(): String? = alone.also { alone = null }
    @Synchronized fun care(ctx: Context, words: String): Intent = ours(ctx, "care").also { alone = words }.putExtra(PROOF, proof(ctx)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun read(activity: Activity, intent: Intent, reopened: Boolean) {
        // Coming back through the list of recent apps hands over the old intent once more. That is not a second share or a second tap.
        if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        when {
            intent.getStringExtra(BY) == "listen" -> if (intent.getStringExtra(PROOF) == proof(activity)) { Ear.fromTile(activity); tell(by("listen"), reopened) }
            intent.getStringExtra(BY) == "care" -> if (intent.getStringExtra(PROOF) == proof(activity)) left()?.let { tell(by("care").put("words", it), reopened) }
            intent.getStringExtra(BY) == "reminder" -> { intent.getStringExtra("entry")?.let { entry -> activity.applicationContext.let { thread { runCatching { Bell.opened(it, entry) } } } }; tell(by("reminder").put("entry", intent.getStringExtra("entry") ?: return).put("go", intent.getStringExtra("go")), reopened) }
            intent.action == Intent.ACTION_VIEW -> if (Guard.ours(intent.dataString)) tell(by("link").put("url", intent.dataString), reopened)
            intent.action == Intent.ACTION_SEND -> share(activity, intent, reopened)
        }
    }

    private fun share(activity: Activity, intent: Intent, reopened: Boolean) {
        val file = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)
        val text = intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
        val app = activity.applicationContext
        // Our leave to read the other app's file ends with this screen, so it is copied at once, and not when the page asks.
        thread {
            val kept = when {
                // "content" only: another app could hand us the address of one of our own files.
                file?.scheme == "content" && intent.type != "text/plain" -> runCatching { Shared.type(intent.type, app.contentResolver.getType(file))?.let { copy(app, file, it) } }.getOrNull() ?: false
                !text.isNullOrBlank() -> { Inbox.add(app, Inbox.fact("share", "text", JSONObject().put("text", text))); true }
                else -> false
            }
            if (kept) tell(by("share"), reopened) else activity.runOnUiThread { Toast.makeText(app, R.string.not_shared, Toast.LENGTH_LONG).show() }
        }
    }
    private fun copy(ctx: Context, uri: Uri, type: String): Boolean = Inbox.addFile(ctx, type, MOST) {
        val name = ctx.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
        (name ?: Shared.name(type)) to (ctx.contentResolver.openInputStream(uri) ?: throw IOException())
    }

    @Synchronized
    private fun tell(how: JSObject, reopened: Boolean) { val a = again; if (reopened && a != null) a(how) else last = how }
}

/** What another app may hand over as a file: a PDF, and a picture that is nothing but a picture. An SVG can hold a script, so it is not among them. */
object Shared {
    private val PICTURES = mapOf("image/jpeg" to "jpg", "image/png" to "png", "image/webp" to "webp", "image/gif" to "gif", "image/heic" to "heic", "image/heif" to "heif")
    /** Many apps say only "image" and a star. Then the file's own word counts, and nothing is guessed. */
    fun type(said: String?, own: String?): String? = listOf(said, own).firstOrNull { it == "application/pdf" || it in PICTURES }
    fun name(type: String): String = "shared.${PICTURES[type] ?: "pdf"}"
}

/** The few things the shell remembers for itself: what was asked, what to follow, what to listen for. Nothing about a person's life. */
object Kept { fun of(ctx: Context) = ctx.getSharedPreferences("shell", Context.MODE_PRIVATE)!! }
