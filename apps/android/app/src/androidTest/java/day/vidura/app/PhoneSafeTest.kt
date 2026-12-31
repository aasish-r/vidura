package day.vidura.app

import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.view.inputmethod.EditorInfo
import android.webkit.WebSettings
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * The only tests that may run on somebody's own phone. They read what Android knows of the app, or open it as a finger on its icon would, look at its settings, and close it. They write nothing,
 * ask for no leave, press nothing and take no picture. ON-DEVICE.md has the line that runs them and no others. A test that does more belongs elsewhere: `test/on-a-phone.test.ts` holds that.
 */
@RunWith(AndroidJUnit4::class)
class PhoneSafeTest : Screens() {
    @Test fun onlyTheseDoorsStandOpenToOtherApps() {
        val p = ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_ACTIVITIES or PackageManager.GET_SERVICES or PackageManager.GET_RECEIVERS or PackageManager.GET_PROVIDERS or PackageManager.MATCH_DISABLED_COMPONENTS)
        val open = (p.activities.orEmpty().filter { it.exported }.map { it.name to it.permission } + p.services.orEmpty().filter { it.exported }.map { it.name to it.permission } +
            p.receivers.orEmpty().filter { it.exported }.map { it.name to it.permission } + p.providers.orEmpty().filter { it.exported }.map { it.name to it.readPermission }).toMap()
        assertEquals(mapOf(
            "day.vidura.app.MainActivity" to null,                                                              // to start it, share to it, and open an invitation
            "day.vidura.app.BackActivity" to null,                                                              // Google's answer comes here (decision 247). What fits no question lets nobody in
            "day.vidura.app.WhyActivity" to null,                                                               // Health Connect asks why; it shows fixed words
            "day.vidura.app.WhyHealth" to "android.permission.START_VIEW_PERMISSION_USAGE",                     // the same, for Android itself
            "day.vidura.app.SayTile" to "android.permission.BIND_QUICK_SETTINGS_TILE",                          // the tile, for Android itself
            "androidx.health.platform.client.impl.sdkservice.HealthDataSdkService" to null,                     // Google's, before Android 14: it answers the Health Connect app and refuses every other
            "day.vidura.app.WakeReceiver" to "com.google.android.c2dm.permission.SEND",                          // Google's service says "look" (decision 248). The debug app's own while that is switched off
            "day.vidura.app.LookNow" to "android.permission.DUMP",                                              // the debug app's own: the look after a wake-up, started by the cable
            // From Google's libraries, each behind a right that no ordinary app can have.
            "androidx.work.impl.background.systemjob.SystemJobService" to "android.permission.BIND_JOB_SERVICE",
            "androidx.work.impl.diagnostics.DiagnosticsReceiver" to "android.permission.DUMP",
            "androidx.profileinstaller.ProfileInstallReceiver" to "android.permission.DUMP",
            "com.google.android.gms.auth.api.signin.RevocationBoundService" to "com.google.android.gms.auth.api.signin.permission.REVOCATION_NOTIFICATION",
        ), open)
    }

    @Test fun theAppAsksAndroidForNoMoreThanThis() {
        val asked = ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_PERMISSIONS).requestedPermissions.orEmpty().map { it.removePrefix("android.permission.") }.toSet()
        val forTests = setOf("com.google.android.c2dm.permission.RECEIVE", "WRITE_CALENDAR", "health.WRITE_SLEEP", "health.WRITE_STEPS", "health.WRITE_WEIGHT", "health.WRITE_MENSTRUATION", "health.WRITE_EXERCISE")   // the debug app's own
        val fromLibraries = setOf("USE_FINGERPRINT", "WAKE_LOCK", "ACCESS_NETWORK_STATE", "FOREGROUND_SERVICE", "${ctx.packageName}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION")
        val ours = setOf("INTERNET", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "USE_EXACT_ALARM", "USE_BIOMETRIC", "RECORD_AUDIO", "READ_CALENDAR", "PACKAGE_USAGE_STATS",
            "health.READ_SLEEP", "health.READ_STEPS", "health.READ_WEIGHT", "health.READ_MENSTRUATION", "health.READ_EXERCISE", "health.READ_HEALTH_DATA_IN_BACKGROUND",
            "ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION", "ACCESS_BACKGROUND_LOCATION",
            "FOREGROUND_SERVICE_SPECIAL_USE", "SYSTEM_ALERT_WINDOW")   // during a focus that somebody started (issue 191). The line above: for "when I get home", asked when somebody says it (decision 171)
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
        for (name in listOf("Shell", "Keys", "Passkeys", "Inbox", "Reminders", "Places", "Sources", "Speech")) assertTrue(name, s.bridge.getPlugin(name).pluginClass.name.startsWith("day.vidura.app."))
    }

    @Test fun theKeyboardIsAskedToLearnNothing() = screen { s ->
        onScreen { val out = EditorInfo(); s.bridge.webView.onCreateInputConnection(out); assertNotEquals(0, out.imeOptions and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) }
    }
}
