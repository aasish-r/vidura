package day.vidura.app

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Any app can hand us an address by naming our screen itself, past the filter in the manifest. */
class GuardLinksTest {
    private val h = BuildConfig.HOST
    @Test fun anInvitationASecondDeviceAndAGroupOpenTheApp() { for (good in listOf("https://$h/i#CODE", "https://$h/link#a.b-c_", "https://$h/with#a.b-c_", "https://$h/i")) assertTrue(good, Guard.ours(good)) }
    @Test fun anotherHostDoesNot() {
        for (bad in listOf("https://evil.example/i#CODE", "https://$h.evil.example/i", "https://$h@evil.example/i", "https://a@$h/i", "https://$h:8443/i", "http://$h/i", "content://$h/i", "intent://$h/i")) assertFalse(bad, Guard.ours(bad))
    }
    @Test fun anotherPathDoesNot() { for (bad in listOf("https://$h/", "https://$h", "https://$h/i/x", "https://$h/with/x", "https://$h/without#a", "https://$h//evil.example/i", "https://$h/_capacitor_file_/data/x", "https://$h/#/you")) assertFalse(bad, Guard.ours(bad)) }
    @Test fun whatIsNoAddressDoesNot() { for (bad in listOf(null, "", "javascript:x", "https://", "https://$h/i#a b", "::")) assertFalse("$bad", Guard.ours(bad)) }
}
