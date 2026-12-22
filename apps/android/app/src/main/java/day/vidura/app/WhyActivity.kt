package day.vidura.app

import android.app.Activity
import android.os.Bundle

/** What Health Connect shows when someone asks why Vidura wants to read there. Android requires such a page from the app itself. */
class WhyActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); setContentView(R.layout.why) }
}
