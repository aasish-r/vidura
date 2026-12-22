package day.vidura.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.ModelDownloadListener
import android.speech.RecognitionListener
import android.speech.RecognitionSupport
import android.speech.RecognitionSupportCallback
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.util.Log
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONArray

/** Why the listening ended, from Android's number for it. `asked`: the person had pressed stop. Quiet is only for when nobody spoke; anything else is told. */
internal fun whyEnded(error: Int, asked: Boolean) = when (error) {
    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "refused"
    SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED -> "none"
    SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> "fetch"
    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> ""
    else -> if (asked) "" else "failed"
}

/** The languages somebody chose, or none. On the disk before it answers, because the app may be stopped a moment later. false: they could not be kept. */
internal fun keepSpoken(kept: SharedPreferences.Editor, all: List<String>): Boolean {
    if (all.isEmpty()) kept.remove("speaks") else { kept.putString("speaks", all.joinToString(",")); kept.putString("languages", all.joinToString(",")) }
    return kept.commit()
}

/** What the person speaks, as the recogniser writes it: the same tag, or else the same language from another country. A language they did not name is never among them. */
internal fun among(wanted: List<String>, has: List<String>) = wanted.mapNotNull { w ->
    has.firstOrNull { it.equals(w, ignoreCase = true) } ?: has.firstOrNull { it.substringBefore('-').equals(w.substringBefore('-'), ignoreCase = true) }
}.distinct()

/** What is listened for, or why not. `why` is empty when listening may begin. `other`: the first language is not heard here and another one is, and the person decides. */
internal data class Plan(val why: String, val languages: List<String>)
internal fun plan(wanted: List<String>, here: List<String>, coming: List<String>, could: List<String>): Plan {
    val all = here + coming + could; val possible = among(wanted, all); val missing = possible - here.toSet()
    val why = when {
        possible.isEmpty() -> "none"
        among(wanted.take(1), all).isEmpty() -> "other"
        missing.isEmpty() -> ""
        coming.containsAll(missing) -> "fetching"
        else -> "fetch"
    }
    return Plan(why, possible)
}

/**
 * Speech into words, on the phone. Only the recogniser that works without a connection is ever made; the other one, which may send the
 * voice away, is not used anywhere in this app. Where a language is missing the page is told, and offers to fetch it.
 * Everything here runs on the main thread, as Android asks.
 */
object Ear {
    /** `words` so far, or `ended` with the reason. */
    fun interface Hears { fun hear(words: String?, final: Boolean, ended: String?) }

    private val main = Handler(Looper.getMainLooper())
    private var recogniser: SpeechRecognizer? = null
    private var hears: Hears? = null
    private var words = ""
    private var stopped = false

    fun possible(ctx: Context) = SpeechRecognizer.isOnDeviceRecognitionAvailable(ctx)
    fun allowed(ctx: Context) = ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    /** The tile was pressed: listen at once, while the page is still coming. The page joins in with `listen` and gets what was heard till then. */
    fun fromTile(ctx: Context) {
        val languages = Kept.of(ctx).getString("languages", null)?.split(',') ?: return   // the first time, the page says which
        if (recogniser == null && possible(ctx) && allowed(ctx)) begin(ctx.applicationContext, languages, emptyList())
    }

    fun listen(ctx: Context, languages: List<String>, hints: List<String>, to: Hears) {
        hears?.let { note("taken over by another listener"); it.hear(null, false, "") }
        hears = to
        if (recogniser != null) { if (words.isNotEmpty()) to.hear(words, false, null) } else begin(ctx.applicationContext, languages, hints)
    }

    /** The last words still come, and then the end. */
    fun stop() { stopped = true; recogniser?.stopListening() }

    private fun begin(ctx: Context, languages: List<String>, hints: List<String>) {
        val r = SpeechRecognizer.createOnDeviceSpeechRecognizer(ctx); recogniser = r; words = ""; stopped = false
        fun start(spoken: List<String>) { r.setRecognitionListener(Listener(r)); r.startListening(ask(spoken, hints)) }
        if (Build.VERSION.SDK_INT < 33) return start(languages)   // Android 12 cannot say what it has. The recogniser says it by failing
        fun known(s: RecognitionSupport?) {
            if (recogniser !== r) return
            if (stopped) return end(r, "")   // pressed again before it had begun
            val p = if (s == null) Plan("", languages) else plan(languages, s.installedOnDeviceLanguages, s.pendingOnDeviceLanguages, s.supportedOnDeviceLanguages)
            if (p.why.isEmpty()) start(p.languages) else end(r, p.why)
        }
        // Just after the phone has started, the recogniser may not know yet what it has. It is asked once more. Then it listens, and an error is told.
        support(ctx, r, languages) { s -> if (s != null) known(s) else main.postDelayed({ if (recogniser === r) support(ctx, r, languages, ::known) }, 1500) }
    }

    /** A number for whoever looks for a fault, in the debug app only. Never a word that was said. */
    private fun note(what: String) { if (BuildConfig.DEBUG) Log.w("Vidura", "speech $what") }

    private fun ask(languages: List<String>, hints: List<String> = emptyList()) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
        putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        putExtra(RecognizerIntent.EXTRA_LANGUAGE, languages.first())
        putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        if (Build.VERSION.SDK_INT >= 33 && hints.isNotEmpty()) putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, ArrayList(hints))
        if (Build.VERSION.SDK_INT >= 34 && languages.size > 1) {   // two languages within one sentence
            putExtra(RecognizerIntent.EXTRA_ENABLE_LANGUAGE_SWITCH, RecognizerIntent.LANGUAGE_SWITCH_HIGH_PRECISION)
            putStringArrayListExtra(RecognizerIntent.EXTRA_LANGUAGE_SWITCH_ALLOWED_LANGUAGES, ArrayList(languages))
        }
    }

    /** null: the recogniser could not say. */
    private fun support(ctx: Context, r: SpeechRecognizer, languages: List<String>, then: (RecognitionSupport?) -> Unit) {
        if (Build.VERSION.SDK_INT >= 33) r.checkRecognitionSupport(ask(languages), ctx.mainExecutor, object : RecognitionSupportCallback {
            override fun onSupportResult(s: RecognitionSupport) = then(s)
            override fun onError(error: Int) { note("support unknown, $error"); then(null) }
        })
    }

    private fun end(r: SpeechRecognizer, why: String) {
        if (recogniser !== r) return
        recogniser = null; r.destroy()
        hears?.hear(null, false, why); hears = null
    }

    private class Listener(private val r: SpeechRecognizer) : RecognitionListener {
        private fun best(b: Bundle?) = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
        override fun onPartialResults(b: Bundle?) { best(b).let { if (it.isNotEmpty() && recogniser === r) { words = it; hears?.hear(it, false, null) } } }
        override fun onResults(b: Bundle?) { note("ended with results"); best(b).let { if (it.isNotEmpty()) hears?.hear(it, true, null) }; end(r, "") }
        override fun onError(error: Int) { note("ended with $error"); end(r, whyEnded(error, stopped)) }
        override fun onReadyForSpeech(p: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(db: Float) {}
        override fun onBufferReceived(b: ByteArray?) {}
        override fun onEndOfSpeech() {}
        override fun onEvent(type: Int, p: Bundle?) {}
    }

    /** Fetches the languages that are missing, one after the other. true: they are all there now. */
    fun fetch(ctx: Context, languages: List<String>, then: (Boolean) -> Unit) {
        if (Build.VERSION.SDK_INT < 33 || !possible(ctx)) return then(false)
        val r = SpeechRecognizer.createOnDeviceSpeechRecognizer(ctx)
        fun over(there: Boolean) { r.destroy(); then(there) }
        support(ctx, r, languages) { s ->
            val missing = ArrayDeque(if (s == null) emptyList() else among(languages, s.installedOnDeviceLanguages + s.pendingOnDeviceLanguages + s.supportedOnDeviceLanguages) - s.installedOnDeviceLanguages.toSet())
            fun next() {
                val one = missing.removeFirstOrNull() ?: return over(s != null)
                if (Build.VERSION.SDK_INT < 34) { r.triggerModelDownload(ask(listOf(one))); return if (missing.isEmpty()) over(false) else next() }   // Android 13 does not say when it is done
                r.triggerModelDownload(ask(listOf(one)), ctx.mainExecutor, object : ModelDownloadListener {
                    override fun onProgress(percent: Int) {}
                    override fun onSuccess() = next()
                    override fun onScheduled() { over(false) }
                    override fun onError(error: Int) = over(false)
                })
            }
            next()
        }
    }

    /** What the recogniser says it has, and what it could fetch. null: it cannot say, as on Android 12. */
    fun has(ctx: Context, then: (Pair<List<String>, List<String>>?) -> Unit) {
        if (Build.VERSION.SDK_INT < 33 || !possible(ctx)) return then(null)
        val r = SpeechRecognizer.createOnDeviceSpeechRecognizer(ctx)
        support(ctx, r, listOf("en-US")) { s -> r.destroy(); then(s?.let { it.installedOnDeviceLanguages.sorted() to (it.supportedOnDeviceLanguages + it.pendingOnDeviceLanguages - it.installedOnDeviceLanguages.toSet()).distinct().sorted() }) }
    }

    /** What the person said they speak. Empty: they said nothing, and the phone's own settings hold. */
    fun mine(ctx: Context) = Kept.of(ctx).getString("speaks", null)?.split(',').orEmpty()
    fun speaks(ctx: Context, all: List<String>) = keepSpoken(Kept.of(ctx).edit(), all)

    fun onMain(work: () -> Unit) { main.post(work) }
}

@CapacitorPlugin(name = "Speech", permissions = [Permission(alias = "ear", strings = [Manifest.permission.RECORD_AUDIO])])
class SpeechPlugin : Plugin() {
    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    fun listen(call: PluginCall) {
        call.setKeepAlive(true)
        when {
            !Ear.possible(context) -> say(call, null, false, "none")
            Ear.allowed(context) -> hear(call)
            mayAsk(Manifest.permission.RECORD_AUDIO) == "no" -> say(call, null, false, "refused")
            else -> { asked(Manifest.permission.RECORD_AUDIO); requestPermissionForAlias("ear", call, "answered") }
        }
    }
    @PermissionCallback
    fun answered(call: PluginCall) { if (Ear.allowed(context)) hear(call) else say(call, null, false, "refused") }

    private fun hear(call: PluginCall) {
        val languages = mine(call); Kept.of(context).edit().putString("languages", languages.joinToString(",")).apply()
        Ear.onMain { Ear.listen(context, languages, call.strings("hints")) { words, final, ended -> say(call, words, final, ended) } }
    }
    private fun say(call: PluginCall, words: String?, final: Boolean, ended: String?) {
        call.resolve(if (ended != null) json("ended" to ended) else json("words" to words, "final" to final))
        if (ended != null) call.release(bridge)
    }

    private fun mine(call: PluginCall) = Ear.mine(context).ifEmpty { call.strings("languages") }

    @PluginMethod
    fun languages(call: PluginCall) { Ear.onMain { Ear.has(context) { h -> call.resolve(json("here" to h?.first?.let(::JSONArray), "could" to h?.second?.let(::JSONArray), "mine" to JSONArray(Ear.mine(context)))) } } }
    @PluginMethod
    fun speaks(call: PluginCall) { if (Ear.speaks(context, call.strings("languages"))) call.resolve() else call.reject("not kept", "not kept") }
    @PluginMethod
    fun stop(call: PluginCall) { Ear.onMain { Ear.stop(); call.resolve() } }
    @PluginMethod
    fun fetch(call: PluginCall) { Ear.onMain { Ear.fetch(context, mine(call)) { call.resolve(json("there" to it)) } } }
}
