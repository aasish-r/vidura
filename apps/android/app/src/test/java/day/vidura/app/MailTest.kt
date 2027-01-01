package day.vidura.app

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** The rules say what to fetch, and Kotlin holds the leave. Whatever they say, it goes to one mailbox, to look at. */
class MailTest {
    @Test fun whatTheRulesAskForIsFetched() {
        for (good in listOf("profile?fields=emailAddress", "messages?q=from%3A(a.example%20OR%20b.example)%20newer_than%3A90d&maxResults=500&fields=messages%2Fid%2CnextPageToken%2CresultSizeEstimate", "messages/18c2a_-b?format=full&fields=id,payload")) assertTrue(good, Mail.allowed(good))
    }
    @Test fun nothingElseIs() {
        for (bad in listOf("", "drafts", "messages/a/trash", "messages/../profile", "../../../drive/v3/files", "https://evil.example/", "//evil.example", "@evil.example/", "messages/a#b", "messages?q=a b", "settings/sendAs", "profile\n", "messages/a\r\nX: y")) assertFalse(bad, Mail.allowed(bad))
    }
}
