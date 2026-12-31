package day.vidura.app

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.verify.domain.DomainVerificationManager
import android.content.pm.verify.domain.DomainVerificationUserState.DOMAIN_STATE_SELECTED
import android.content.pm.verify.domain.DomainVerificationUserState.DOMAIN_STATE_VERIFIED
import android.net.Uri
import android.os.Bundle
import java.net.URI
import java.net.URISyntaxException
import java.net.URLDecoder
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64

/**
 * One question to Google's page, and its one answer (docs/decisions/247). It lives in memory alone: when the app has ended meanwhile, no answer fits any more and the person taps once more.
 * An answer that does not fit changes nothing.
 */
class Way(private val client: String, private val host: String, private val clock: () -> Long) {
    /** What Google said. `leave` is the only place where it stands. No `toString`: this is no data class on purpose. */
    class Said(val leave: String?, val why: String)
    private var state: String? = null
    private var since = 0L

    /** Where the browser is sent. A new question puts an end to the one before it. */
    @Synchronized fun ask(): String {
        val s = MARK + Base64.getUrlEncoder().withoutPadding().encodeToString(ByteArray(32).also { SecureRandom().nextBytes(it) }); state = s; since = clock()
        val what = mapOf("client_id" to client, "redirect_uri" to "https://$host$PATH", "response_type" to "token", "scope" to Drawer.LEAVE, "state" to s, "prompt" to "select_account")
        return "$GOOGLE?" + what.entries.joinToString("&") { "${it.key}=${URLEncoder.encode(it.value, "UTF-8")}" }
    }
    @Synchronized fun end() { state = null }
    /** For its tests. */
    val waits: Boolean @Synchronized get() = state != null

    /** null: nobody asked for this, or it was too long ago, or it was answered already. */
    @Synchronized fun answer(link: String?): Said? {
        val said = said(link) ?: return null; val one = { k: String -> said[k]?.singleOrNull().orEmpty() }
        val s = state ?: return null
        if (!MessageDigest.isEqual(s.toByteArray(), one("state").toByteArray())) return null
        state = null
        if (clock() - since !in 0..LASTS) return null
        if ("error" in said) return Said(null, if (one("error") == "access_denied") "no" else "failed")
        // Somebody can take the tick away at Google and still go on. That is a no.
        if (Drawer.LEAVE !in one("scope").split(' ')) return Said(null, "no")
        val leave = one("access_token"); return if (leave.isNotEmpty() && one("token_type").equals("bearer", ignoreCase = true)) Said(leave, "yes") else Said(null, "failed")
    }

    /** What stands behind the `#`, at the one address and at no other. */
    private fun said(link: String?): Map<String, List<String>>? {
        val l = try { URI(link ?: return null) } catch (_: URISyntaxException) { return null }
        if (l.scheme != "https" || l.host != host || l.port != -1 || l.userInfo != null || l.path != PATH || l.rawQuery != null) return null
        return try { l.rawFragment.orEmpty().split('&').groupBy({ URLDecoder.decode(it.substringBefore('='), "UTF-8") }, { URLDecoder.decode(it.substringAfter('=', ""), "UTF-8") }) } catch (_: IllegalArgumentException) { null }
    }

    companion object {
        /** Not /g: a browser on the same phone comes back there, and Android would give its answer to the app. */
        const val PATH = "/ga"
        /** The page at that address knows by it that the answer was for the app. */
        const val MARK = "app-"
        const val LASTS = 10 * 60_000L
        private const val GOOGLE = "https://accounts.google.com/o/oauth2/v2/auth"

        /** Does Android give this address to our app and to no other? Since Android 12 it does so where the site names the app, or where the person said so in the settings. Otherwise the leave would come to the browser. */
        fun comesBack(ctx: Context): Boolean = try {
            val s = ctx.getSystemService(DomainVerificationManager::class.java).getDomainVerificationUserState(ctx.packageName)
            s != null && s.isLinkHandlingAllowed && s.hostToStateMap[BuildConfig.HOST].let { it == DOMAIN_STATE_VERIFIED || it == DOMAIN_STATE_SELECTED }
        } catch (_: Exception) { false }

        /** The person's own browser, whatever other app would like to take the address. Drawn over Vidura where the browser can do that, and gone when Vidura is back. */
        fun open(from: Activity, address: String) = from.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(address)).apply {
            selector = Intent(Intent.ACTION_VIEW, Uri.fromParts("https", "", null)).addCategory(Intent.CATEGORY_BROWSABLE)
            putExtras(Bundle().apply { putBinder("android.support.customtabs.extra.SESSION", null) })
        })
    }
}

/**
 * The door for Google's answer, and for nothing else. It stands open, without a picture, between Vidura and the browser that it opens, for as long as one question lasts.
 * That is more than order: Android writes the whole address of a screen that a link has opened into the phone's log (`capturedLink`, seen on Android 17). One that is there already only gets the link handed over, and it stands nowhere.
 * The web view and its bridge never see it. Any app may knock here. What does not fit ends the question and lets nobody in; with no question open it only brings Vidura to the front.
 */
class BackActivity : Activity() {
    private var away = false
    private var told = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val address = next; next = null
        // Android took this screen away while the browser was in front, and makes it anew for the answer or for whoever comes back without one. Has the app ended too, nobody waits any more, and what comes is dropped.
        if (savedInstanceState != null) { away = true; return }
        // Opened by a link: nobody here waits for anything.
        if (intent.action == Intent.ACTION_VIEW || address == null) {
            told = true; intent = Intent()
            if (isTaskRoot) startActivity(Intent(this, MainActivity::class.java).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
            return finish()
        }
        try { Way.open(this, address) } catch (_: ActivityNotFoundException) { tell(null, "cannot") }
    }
    override fun onStop() { super.onStop(); away = true }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); tell(intent.takeIf { it.action == Intent.ACTION_VIEW }?.dataString, "failed") }
    /** The browser is gone and has brought nothing: it was closed. */
    override fun onResume() { super.onResume(); if (away) tell(null, "no") }
    /** Vidura was opened by its icon meanwhile, and Android took away what lay on it. */
    override fun onDestroy() { super.onDestroy(); if (isFinishing) tell(null, "no") }
    private fun tell(link: String?, otherwise: String) { if (told) return; told = true; heard?.invoke(link, otherwise); finish() }

    companion object {
        /** Who waits: the one plugin. It gets the answer, or what is to be said without one. */
        @Volatile var heard: ((String?, String) -> Unit)? = null
        /** Where the browser is sent. Handed over in memory: it holds the question. */
        private var next: String? = null
        fun ask(from: Activity, address: String) { next = address; from.startActivity(Intent(from, BackActivity::class.java)) }
    }
}
