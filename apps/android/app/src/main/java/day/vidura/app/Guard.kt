package day.vidura.app

import android.app.Activity
import android.app.Application
import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.os.PersistableBundle
import android.util.AttributeSet
import android.view.KeyEvent
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputConnection
import android.webkit.WebSettings
import android.webkit.WebView
import com.getcapacitor.CapacitorWebView
import com.getcapacitor.Plugin
import com.getcapacitor.annotation.CapacitorPlugin
import java.net.URI
import java.net.URISyntaxException

/** What the phone around the app gets to see of it, and what the web view may do. */
object Guard {
    fun on(activity: Activity, web: WebView) {
        rules(web.settings)
        // The list of recent apps shows a picture of each. Ours would show somebody's day to whoever holds the phone for a moment, so it stays empty.
        // Taking a picture of the screen by hand still works: that is the person's own choice.
        if (Build.VERSION.SDK_INT >= 33) activity.setRecentsScreenshotEnabled(false)
        activity.registerActivityLifecycleCallbacks(object : Watch() {
            // Before Android 13 there is no such switch. There the whole window is closed to pictures while nobody is using it.
            override fun onActivityPaused(a: Activity) { if (Build.VERSION.SDK_INT < 33) a.window.addFlags(FLAG_SECURE) }
            override fun onActivityResumed(a: Activity) { if (Build.VERSION.SDK_INT < 33) a.window.clearFlags(FLAG_SECURE) }
        })
        web.viewTreeObserver.addOnWindowFocusChangeListener { if (it) tidy(activity) }
    }

    /** The page is made of the app's own files. It needs no other file, no place on the map and no second window. */
    private fun rules(s: WebSettings) {
        s.allowFileAccess = false; s.allowContentAccess = false; s.setGeolocationEnabled(false)
        s.javaScriptCanOpenWindowsAutomatically = false; s.setSupportMultipleWindows(false); s.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
    }

    /** Only an invitation, the link of a second device and the link to a group, at our own address. An app that names our screen itself goes past the filter in the manifest. */
    fun ours(link: String?): Boolean {
        val l = try { URI(link ?: return false) } catch (_: URISyntaxException) { return false }
        return l.scheme == "https" && l.host == BuildConfig.HOST && l.port == -1 && l.userInfo == null && l.path in setOf("/i", "/link", "/with")
    }

    /** One mail in Gmail on the web, in the first account or in the one that is named. Gmail's app takes every such address for itself and then shows its inbox, so this one goes to the browser (MainActivity). */
    fun oneMail(link: String?): Boolean {
        val l = try { URI(link ?: return false) } catch (_: URISyntaxException) { return false }
        return l.scheme == "https" && l.host == "mail.google.com" && l.port == -1 && l.userInfo == null && (l.path == "/mail/u/0/" && l.rawQuery == null || l.path == "/mail/" && Regex("authuser=[A-Za-z0-9._~!*'()%-]{3,960}").matches(l.rawQuery.orEmpty())) && Regex("all/[0-9a-f]{12,20}").matches(l.fragment.orEmpty())
    }

    // ---- the clipboard ----

    private const val LABEL = "Vidura"
    const val STAYS = 60_000L
    /** When the secret on the clipboard has been there long enough. 0: there is none of ours. */
    @Volatile var until = 0L
        private set

    fun copy(activity: Activity, secret: String, stays: Long = STAYS) = activity.runOnUiThread {
        val clip = ClipData.newPlainText(LABEL, secret)
        clip.description.extras = PersistableBundle().apply { putBoolean(if (Build.VERSION.SDK_INT >= 33) ClipDescription.EXTRA_IS_SENSITIVE else "android.content.extra.IS_SENSITIVE", true) }
        activity.getSystemService(ClipboardManager::class.java).setPrimaryClip(clip)
        until = System.currentTimeMillis() + stays
        activity.window.decorView.postDelayed({ tidy(activity) }, stays + 50)
    }

    /** Takes our own secret off the clipboard when its time is over. Android lets only the app in front look there, so this may wait until the person comes back. What they copied since stays. */
    fun tidy(activity: Activity) {
        if (until == 0L || System.currentTimeMillis() < until || !activity.hasWindowFocus()) return
        val board = activity.getSystemService(ClipboardManager::class.java)
        if (board.primaryClipDescription?.label == LABEL) board.clearPrimaryClip()
        until = 0L
    }

    private open class Watch : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(a: Activity, state: Bundle?) = Unit
        override fun onActivityStarted(a: Activity) = Unit
        override fun onActivityResumed(a: Activity) = Unit
        override fun onActivityPaused(a: Activity) = Unit
        override fun onActivityStopped(a: Activity) = Unit
        override fun onActivitySaveInstanceState(a: Activity, state: Bundle) = Unit
        override fun onActivityDestroyed(a: Activity) = Unit
    }
}

/**
 * Stands in the place of Capacitor's own plugin of this name, which can point the page at other files. Ours can do nothing, and it comes later, so it wins.
 * The two others that Capacitor brings and we do not use, for requests past the page's rules and for cookies, are switched off in capacitor.config.json.
 */
@CapacitorPlugin(name = "WebView")
class NoWebView : Plugin()

/** The web view, with one wish to the keyboard: learn nothing from what is typed here, neither a sealed number nor an ordinary sentence. */
class QuietWebView(context: Context, attrs: AttributeSet) : CapacitorWebView(context, attrs) {
    override fun onCreateInputConnection(out: EditorInfo): InputConnection? = super.onCreateInputConnection(out).also { out.imeOptions = out.imeOptions or EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING }

    /** Old keyboards send whole words as one key, and Capacitor puts those between quotation marks in a line for the page. A word that could end the line there is left out. */
    @Suppress("DEPRECATION")
    override fun dispatchKeyEvent(e: KeyEvent): Boolean = if (e.action == KeyEvent.ACTION_MULTIPLE && (e.characters ?: "'").any { it in "'\\\n\r\u2028\u2029" }) false else super.dispatchKeyEvent(e)
}
