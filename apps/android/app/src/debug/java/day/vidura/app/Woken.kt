package day.vidura.app

import android.content.Context
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.installations.FirebaseInstallations
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import java.util.concurrent.TimeUnit

/**
 * Where Google reaches this phone, with Google's own library for messages and nothing else of Firebase (docs/decisions/262). Switched off for people: it is in the debug app alone.
 * It begins only here and only when it is asked, never by itself, and without the four names of a project in apps/android/wake.json not at all.
 */
object Woken {
    /** As our server knows such an address (workers/vault/src/webpush.ts). */
    private const val AT = "https://fcm.googleapis.com/app/"

    fun begin(ctx: Context): Boolean {
        if (BuildConfig.WAKE_PROJECT.isEmpty()) return false
        synchronized(this) {
            if (FirebaseApp.getApps(ctx).isEmpty()) FirebaseApp.initializeApp(ctx, FirebaseOptions.Builder().setProjectId(BuildConfig.WAKE_PROJECT).setApplicationId(BuildConfig.WAKE_APP).setApiKey(BuildConfig.WAKE_KEY).setGcmSenderId(BuildConfig.WAKE_SENDER).build())
        }
        return true
    }

    /** null where there is no project, no Google, no connection, or no answer. What Google reaches is this installation of the app, by a number that Google makes for it. */
    fun place(ctx: Context): String? = if (!begin(ctx)) null else runCatching { wait(FirebaseMessaging.getInstance().register()); wait(FirebaseInstallations.getInstance().id) }.getOrNull()?.takeIf { Regex("[\\w-]{20,40}").matches(it) }?.let { AT + it }

    /** This phone is not to be woken any more: Google forgets the number too, and all that hangs on it. */
    fun end(ctx: Context) { if (begin(ctx)) { runCatching { wait(FirebaseMessaging.getInstance().unregister()) }; runCatching { wait(FirebaseInstallations.getInstance().delete()) } } }
    private fun <T> wait(task: Task<T>): T = Tasks.await(task, 15, TimeUnit.SECONDS)
}

/** "Wake up and look." It carries nothing, and whatever stood in it would not be read. A new number is told to our server when the app is next opened; until then the phone looks by itself. */
class WakeService : FirebaseMessagingService() {
    override fun onCreate() { Woken.begin(this); super.onCreate() }
    override fun onMessageReceived(m: RemoteMessage) = Elsewhere.woken(applicationContext)
}
