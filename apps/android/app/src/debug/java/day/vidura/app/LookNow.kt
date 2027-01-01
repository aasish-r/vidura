package day.vidura.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlin.concurrent.thread

/** The debug app alone: what comes after Google's wake-up, started from the computer that the phone is connected to. On the simulated phone Google does not know the address that it gives out (docs/decisions/248), so the way behind it is tried by itself. */
/** `once`: and nothing is put off when nobody answers. */
class LookNow : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) { val app = ctx.applicationContext; val over = goAsync(); thread { try { if (intent.hasExtra("once")) Elsewhere.now(app, 4_000) else Elsewhere.woken(app) } finally { over.finish() } } }
}
