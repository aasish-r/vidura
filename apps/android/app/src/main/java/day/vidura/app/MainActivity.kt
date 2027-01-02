package day.vidura.app

import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.os.SystemClock
import android.view.View
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback

import com.getcapacitor.BridgeActivity
import com.getcapacitor.BridgeWebViewClient
import com.getcapacitor.WebViewListener

/** The one screen: the web app, packed in the app, in a web view. */
class MainActivity : BridgeActivity() {
    /** Where the person was: the page's address without the host. */
    private var place: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugins(listOf(NoWebView::class.java, ShellPlugin::class.java, KeysPlugin::class.java, PasskeysPlugin::class.java, GooglePlugin::class.java, InboxPlugin::class.java, RemindersPlugin::class.java, PlacesPlugin::class.java, NewsPlugin::class.java, FocusPlugin::class.java, SourcesPlugin::class.java, SpeechPlugin::class.java, SavePlugin::class.java))
        if (savedInstanceState == null) Opening.read(this, intent, reopened = false)
        super.onCreate(null)   // The page comes back from its records and not from a saved copy of the view
        val web = bridge ?: return
        Guard.on(this, web.webView)

        // Capacitor would make room for the bars and the keyboard here, and the web view (144 and later) does the same inside the page: together it is twice.
        // So `insetsHandling` is off in capacitor.config.json, and the page keeps clear of both by itself.
        // Paper from the first moment, and not a white flash until the page has drawn itself.
        web.webView.setBackgroundColor(getColor(R.color.canvas))

        // What is typed here may be a number that belongs sealed. No password manager is offered it, nor anything else.
        web.webView.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS

        // The page keeps its steps in the browser's history, and an open sheet is one of them. With none left, back is Android's own, with its own animation.
        val back = object : OnBackPressedCallback(false) { override fun handleOnBackPressed() = web.webView.goBack() }
        onBackPressedDispatcher.addCallback(this, back)
        val rules = assets.open("rules.txt").bufferedReader().use { it.readText() }
        web.webViewClient = object : BridgeWebViewClient(web) {
            /** A page's rules stand in the page. A worker has none from there: it goes by what came with its own script. */
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val answer = super.shouldInterceptRequest(view, request)
                if (request.url.path?.endsWith(".js") == true) answer?.responseHeaders = answer.responseHeaders.orEmpty() + ("Content-Security-Policy" to rules)
                return answer
            }
            /** "Open the mail": in the person's own browser. Every other address outside goes the way that Capacitor gives it. */
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val to = request.url.toString(); if (!request.isForMainFrame || !Guard.oneMail(to)) return super.shouldOverrideUrlLoading(view, request)
                return try { Way.open(this@MainActivity, to); true } catch (_: ActivityNotFoundException) { super.shouldOverrideUrlLoading(view, request) }
            }
            override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                super.doUpdateVisitedHistory(view, url, isReload)
                place = url.removePrefix(web.localUrl); back.isEnabled = view.canGoBack()
            }
        }
        // Android may stop the web view's own process to get memory back, or it may crash. The records are safe: they are written before anything is said to be done.
        web.addWebViewListener(object : WebViewListener() { override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail) = startAgain() })
        savedInstanceState?.getString(PLACE)?.let { web.webView.loadUrl(web.localUrl + it) }
    }

    /** A new screen at the same place. Twice within ten seconds means that starting again does not help, so then the app closes. */
    private fun startAgain(): Boolean {
        val now = SystemClock.elapsedRealtime(); val again = now - lastGone < 10_000; lastGone = now
        if (again) finish() else recreate()
        return true
    }

    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); outState.putString(PLACE, place) }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); if (ready) Opening.read(this, intent, reopened = true); ready = true }
    /** Capacitor calls `onNewIntent` once by itself while it starts, with the intent that was read already. */
    private var ready = false

    private companion object { const val PLACE = "place"; var lastGone = -60_000L }
}
