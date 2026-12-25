package day.vidura.app

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.os.Build.VERSION.SDK_INT
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager.LayoutParams.FLAG_SECURE
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.ClassRule
import org.junit.Test
import org.junit.runner.RunWith

/** The app as the rest of the phone sees it. These clear the clipboard, type, and take pictures of the list of recent apps, so not on somebody's phone. What only looks is in `PhoneSafeTest`. */
@RunWith(AndroidJUnit4::class)
class GuardTest : Screens() {
    companion object { @ClassRule @JvmField val only = EmulatorOnly() }
    private val LOUD = Color.MAGENTA
    private val board = ctx.getSystemService(ClipboardManager::class.java)
    private fun shell(command: String) = ParcelFileDescriptor.AutoCloseInputStream(test.uiAutomation.executeShellCommand(command)).use { String(it.readBytes()) }

    @Test fun aWordFromAKeyboardStaysAWord() = screen { s ->
        fun page(script: String): String { var got: String? = null; test.runOnMainSync { s.bridge.webView.evaluateJavascript(script) { got = it } }; until("the page answers") { got != null }; return got!! }
        @Suppress("DEPRECATION") fun type(word: String) { onScreen { s.bridge.webView.dispatchKeyEvent(KeyEvent(SystemClock.uptimeMillis(), word, -1, 0)) }; Thread.sleep(300) }
        until("a box to type in") { page("(() => { if (document.readyState !== 'complete') return false; const t = document.querySelector('#typed') ?? document.body.appendChild(Object.assign(document.createElement('textarea'), { id: 'typed' })); t.focus(); return document.activeElement === t; })()") == "true" }
        type("bread"); assertEquals("a plain word arrives", "\"bread\"", page("document.querySelector('#typed').value"))
        type("'; globalThis.ran = 1; '"); assertEquals("null", page("globalThis.ran")); assertEquals("\"bread\"", page("document.querySelector('#typed').value"))
    }

    @Test fun theListOfRecentAppsShowsNoPictureOfThePage() = screen { s ->
        assertEquals("a picture taken by hand still works", 0, onScreen { s.window.attributes.flags } and FLAG_SECURE)
        if (SDK_INT >= 33) {
            // The whole window in one loud colour, and then the list is looked at.
            onScreen { s.addContentView(View(s).apply { setBackgroundColor(LOUD) }, ViewGroup.LayoutParams(-1, -1)) }
            val shown = seenInTheList(s, 6); assertFalse("the list shows the page: $seen", shown)
            // With our rule taken away it has to be seen, or the look above proves nothing.
            onScreen { s.setRecentsScreenshotEnabled(true) }
            ctx.startActivity(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); until("the app is in front again") { s.hasWindowFocus() }
            assertTrue("this look at the list sees nothing at all", seenInTheList(s, 15))
        } else {
            shell("input keyevent 3"); until("the window is closed to pictures") { onScreen { s.window.attributes.flags } and FLAG_SECURE != 0 }
        }
    }

    private var seen = ""
    private fun front() = shell("dumpsys window").lineSequence().firstOrNull { "mCurrentFocus" in it }?.trim().orEmpty()
    /** Leaves by the home button, opens the list, and looks at it for some seconds. */
    private fun seenInTheList(s: MainActivity, seconds: Int): Boolean {
        Thread.sleep(1500); shell("input keyevent KEYCODE_HOME"); until("the app is left") { !s.hasWindowFocus() }
        // On a slow phone the start page comes late, and until then our own window still stands there, going away. That is no list, so the look begins once another app is in front.
        until("another app is in front", 60) { front().let { "/" in it && ctx.packageName !in it } }; Thread.sleep(2000); shell("input keyevent KEYCODE_APP_SWITCH"); Thread.sleep(1500)
        val end = System.currentTimeMillis() + seconds * 1000
        while (System.currentTimeMillis() < end) {
            val p = test.uiAutomation.takeScreenshot()?.copy(Bitmap.Config.ARGB_8888, false)
            if (p != null) { var n = 0; for (x in 0 until p.width step 20) for (y in 0 until p.height step 20) { val c = p.getPixel(x, y); if (Color.red(c) > 180 && Color.green(c) < 90 && Color.blue(c) > 180) n++ }; if (n > 50) { seen = "$n points, with ${front()}"; return true } }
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
