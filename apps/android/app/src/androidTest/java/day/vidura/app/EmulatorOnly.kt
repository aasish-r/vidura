package day.vidura.app

import android.os.Build
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.rules.TestRule
import org.junit.runner.Description
import org.junit.runners.model.Statement

/**
 * For tests that write, delete, press or ask: they refuse to run on a real phone, where the app may hold somebody's records. As a rule of the class it comes before everything of the test, also before
 * what is done before each one. Whatever is not surely Android's own emulator counts as a phone. `-e asPhone yes` makes the emulator count as one, to see them refuse. Nothing makes a phone count as an emulator.
 */
class EmulatorOnly : TestRule {
    override fun apply(base: Statement, test: Description) = object : Statement() {
        override fun evaluate() {
            val emulator = Build.HARDWARE == "ranchu" && Build.PRODUCT.startsWith("sdk_") && InstrumentationRegistry.getArguments().getString("asPhone") == null
            if (!emulator) throw AssertionError("refuses to run on a phone: ${test.className} writes, deletes or asks. Only PhoneSafeTest may run here")
            base.evaluate()
        }
    }
}
