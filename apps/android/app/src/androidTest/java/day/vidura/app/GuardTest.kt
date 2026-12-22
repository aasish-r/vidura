package day.vidura.app

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Build.VERSION.SDK_INT
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import android.view.inputmethod.EditorInfo
import android.webkit.WebSettings
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/** The app as the rest of the phone sees it: other apps, the keyboard, the clipboard, the list of recent apps, a backup. */
@RunWith(AndroidJUnit4::class)
class GuardTest {
    private val LOUD = Color.MAGENTA
    private val test = InstrumentationRegistry.getInstrumentation()
    private val ctx: Context = test.targetContext
    private val board = ctx.getSystemService(ClipboardManager::class.java)
    private fun shell(command: String) = ParcelFileDescriptor.AutoCloseInputStream(test.uiAutomation.executeShellCommand(command)).use { String(it.readBytes()) }
    private fun until(what: String, seconds: Int = 15, ok: () -> Boolean) { val end = System.currentTimeMillis() + seconds * 1000; while (!ok()) { assertTrue(what, System.currentTimeMillis() < end); Thread.sleep(100) } }
    private fun <T> screen(act: (MainActivity) -> T): T {
        val s = test.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        try { until("the app is in front") { s.hasWindowFocus() }; return act(s) } finally { test.runOnMainSync { s.finish() } }
    }
    private fun <T> onScreen(make: () -> T): T { var out: Result<T>? = null; test.runOnMainSync { out = runCatching(make) }; return out!!.getOrThrow() }

    @Test fun onlyTheseDoorsStandOpenToOtherApps() {
        val p = ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_ACTIVITIES or PackageManager.GET_SERVICES or PackageManager.GET_RECEIVERS or PackageManager.GET_PROVIDERS or PackageManager.MATCH_DISABLED_COMPONENTS)
        val open = (p.activities.orEmpty().filter { it.exported }.map { it.name to it.permission } + p.services.orEmpty().filter { it.exported }.map { it.name to it.permission } +
            p.receivers.orEmpty().filter { it.exported }.map { it.name to it.permission } + p.providers.orEmpty().filter { it.exported }.map { it.name to it.readPermission }).toMap()
        assertEquals(mapOf(
            "day.vidura.app.MainActivity" to null,                                                              // to start it, share to it, and open an invitation
            "day.vidura.app.WhyActivity" to null,                                                               // Health Connect asks why; it shows fixed words
            "day.vidura.app.WhyHealth" to "android.permission.START_VIEW_PERMISSION_USAGE",                     // the same, for Android itself
            "day.vidura.app.SayTile" to "android.permission.BIND_QUICK_SETTINGS_TILE",                          // the tile, for Android itself
            "androidx.health.platform.client.impl.sdkservice.HealthDataSdkService" to null,                     // Google's, before Android 14: it answers the Health Connect app and refuses every other
            // From Google's libraries, each behind a right that no ordinary app can have.
            "androidx.work.impl.background.systemjob.SystemJobService" to "android.permission.BIND_JOB_SERVICE",
            "androidx.work.impl.diagnostics.DiagnosticsReceiver" to "android.permission.DUMP",
            "androidx.profileinstaller.ProfileInstallReceiver" to "android.permission.DUMP",
            "com.google.android.gms.auth.api.signin.RevocationBoundService" to "com.google.android.gms.auth.api.signin.permission.REVOCATION_NOTIFICATION",
        ), open)
    }

    @Test fun theAppAsksAndroidForNoMoreThanThis() {
        val asked = ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_PERMISSIONS).requestedPermissions.orEmpty().map { it.removePrefix("android.permission.") }.toSet()
        val forTests = setOf("WRITE_CALENDAR", "health.WRITE_SLEEP", "health.WRITE_STEPS", "health.WRITE_WEIGHT", "health.WRITE_MENSTRUATION", "health.WRITE_EXERCISE")   // the debug app's own
        val fromLibraries = setOf("USE_FINGERPRINT", "WAKE_LOCK", "ACCESS_NETWORK_STATE", "FOREGROUND_SERVICE", "${ctx.packageName}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION")
        val ours = setOf("INTERNET", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "USE_EXACT_ALARM", "USE_BIOMETRIC", "RECORD_AUDIO", "READ_CALENDAR", "PACKAGE_USAGE_STATS",
            "health.READ_SLEEP", "health.READ_STEPS", "health.READ_WEIGHT", "health.READ_MENSTRUATION", "health.READ_EXERCISE", "health.READ_HEALTH_DATA_IN_BACKGROUND")
        assertEquals(ours + fromLibraries + forTests, asked - "SCHEDULE_EXACT_ALARM")                          // that one up to Android 12 only
    }

    @Test fun nothingGoesIntoABackup() { assertEquals(0, ctx.applicationInfo.flags and ApplicationInfo.FLAG_ALLOW_BACKUP) }

    @Test fun theWebViewMayDoNoMoreThanThePageNeeds() = screen { s ->
        onScreen {
            val w = s.bridge.webView.settings
            assertFalse("files", w.allowFileAccess); assertFalse("other apps' files", w.allowContentAccess)
            @Suppress("DEPRECATION") assertFalse("files from files", w.allowFileAccessFromFileURLs || w.allowUniversalAccessFromFileURLs)
            assertFalse("windows by itself", w.javaScriptCanOpenWindowsAutomatically); assertFalse("second windows", w.supportMultipleWindows()); assertEquals(WebSettings.MIXED_CONTENT_NEVER_ALLOW, w.mixedContentMode)
        }
    }

    @Test fun thePageReachesNothingInKotlinButOurOwn() = screen { s ->
        for (off in listOf("CapacitorHttp", "CapacitorCookies")) assertNull(off, s.bridge.getPlugin(off))
        val own = s.bridge.getPlugin("WebView").methods.map { it.name } - setOf("addListener", "removeListener", "removeAllListeners", "checkPermissions", "requestPermissions")
        assertEquals("what is left of Capacitor's own", emptyList<String>(), own)
        for (name in listOf("Shell", "Keys", "Passkeys", "Inbox", "Reminders", "Sources", "Speech")) assertTrue(name, s.bridge.getPlugin(name).pluginClass.name.startsWith("day.vidura.app."))
    }

    @Test fun aWordFromAKeyboardStaysAWord() = screen { s ->
        fun page(script: String): String { var got: String? = null; test.runOnMainSync { s.bridge.webView.evaluateJavascript(script) { got = it } }; until("the page answers") { got != null }; return got!! }
        @Suppress("DEPRECATION") fun type(word: String) { onScreen { s.bridge.webView.dispatchKeyEvent(KeyEvent(SystemClock.uptimeMillis(), word, -1, 0)) }; Thread.sleep(300) }
        until("a box to type in") { page("(() => { if (document.readyState !== 'complete') return false; const t = document.querySelector('#typed') ?? document.body.appendChild(Object.assign(document.createElement('textarea'), { id: 'typed' })); t.focus(); return document.activeElement === t; })()") == "true" }
        type("bread"); assertEquals("a plain word arrives", "\"bread\"", page("document.querySelector('#typed').value"))
        type("'; globalThis.ran = 1; '"); assertEquals("null", page("globalThis.ran")); assertEquals("\"bread\"", page("document.querySelector('#typed').value"))
    }

    @Test fun theKeyboardIsAskedToLearnNothing() = screen { s ->
        onScreen { val out = EditorInfo(); s.bridge.webView.onCreateInputConnection(out); assertNotEquals(0, out.imeOptions and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) }
    }

    @Test fun theListOfRecentAppsShowsNoPictureOfThePage() = screen { s ->
        assertEquals("a picture taken by hand still works", 0, onScreen { s.window.attributes.flags } and FLAG_SECURE)
        if (SDK_INT >= 33) {
            // The whole window in one loud colour, and then the list is looked at.
            onScreen { s.addContentView(View(s).apply { setBackgroundColor(LOUD) }, ViewGroup.LayoutParams(-1, -1)) }
            assertFalse("the list shows the page", seenInTheList(s, 6))
            // With our rule taken away it has to be seen, or the look above proves nothing.
            onScreen { s.setRecentsScreenshotEnabled(true) }
            ctx.startActivity(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); until("the app is in front again") { s.hasWindowFocus() }
            assertTrue("this look at the list sees nothing at all", seenInTheList(s, 15))
        } else {
            shell("input keyevent 3"); until("the window is closed to pictures") { onScreen { s.window.attributes.flags } and FLAG_SECURE != 0 }
        }
    }

    /** Leaves by the home button, opens the list, and looks at it for some seconds. */
    private fun seenInTheList(s: MainActivity, seconds: Int): Boolean {
        Thread.sleep(1500); shell("input keyevent KEYCODE_HOME"); until("the app is left") { !s.hasWindowFocus() }; Thread.sleep(2000); shell("input keyevent KEYCODE_APP_SWITCH"); Thread.sleep(1500)
        val end = System.currentTimeMillis() + seconds * 1000
        while (System.currentTimeMillis() < end) {
            val p = test.uiAutomation.takeScreenshot()?.copy(Bitmap.Config.ARGB_8888, false)
            if (p != null) { var n = 0; for (x in 0 until p.width step 20) for (y in 0 until p.height step 20) { val c = p.getPixel(x, y); if (Color.red(c) > 180 && Color.green(c) < 90 && Color.blue(c) > 180) n++ }; if (n > 50) return true }
            Thread.sleep(500)
        }
        return false
    }

    @Test fun aSecretIsMarkedOnTheClipboardAndDoesNotStay() = screen { s ->
        Guard.copy(s, "ABCD-EFGH", 1500); until("it is there") { onScreen { board.primaryClip?.getItemAt(0)?.text?.toString() } == "ABCD-EFGH" }
        val mark = if (SDK_INT >= 33) ClipDescription.EXTRA_IS_SENSITIVE else "android.content.extra.IS_SENSITIVE"
        assertTrue("marked", onScreen { board.primaryClipDescription!!.extras!!.getBoolean(mark) })
        until("it is gone") { onScreen { !board.hasPrimaryClip() } }
        // What the person copied since is theirs.
        Guard.copy(s, "ABCD-EFGH", 1500); until("it is there") { onScreen { board.primaryClip?.getItemAt(0)?.text?.toString() } == "ABCD-EFGH" }
        onScreen { board.setPrimaryClip(ClipData.newPlainText("theirs", "bread")) }; until("we stopped looking") { Guard.until == 0L }
        assertEquals("bread", onScreen { board.primaryClip!!.getItemAt(0).text.toString() })
    }
}
