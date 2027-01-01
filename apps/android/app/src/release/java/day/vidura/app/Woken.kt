package day.vidura.app

import android.content.Context

/** Google wakes nobody in the app that people install: its library for messages is not in there (docs/decisions/258). The phone looks by itself. What the debug app does instead stands in src/debug. */
object Woken {
    fun place(ctx: Context): String? = null
    fun end(ctx: Context) {}
}
