package day.vidura.app

/** What is true when Google gives no leave for mail: small rules without a phone in them, so that each can be tried (docs/decisions/170, "Why there is no leave"). */
object MailSays {
    /** Google's numbers for what may be otherwise in a moment: no line, no answer in time, broken off, a fault inside. All others stay: this app is not known, or the phone has no Google. */
    private val SOON = setOf(7, 8, 14, 15, 20, 22)
    private const val NOT_KNOWN = 10
    fun soon(code: Int): Boolean = code in SOON

    /** A reading without a leave. ended: there was one on this phone. none: there never was, and nothing has ended. */
    fun none(had: Boolean): String = if (had) "ended" else "none"

    /**
     * What became of Google's page. `leave`: what Google says when it is asked afterwards. `back`: the page came to its own end. `code`: Google's number for a no.
     * yes. closed: a no and a page that was shut look the same from here. unticked: gone through, without the box for mail. cannot: Google does not know this app. failed: nobody can say, and it can be tried again.
     */
    fun asked(leave: String, back: Boolean, code: Int?): String = when {
        leave == "yes" -> "yes"
        code == NOT_KNOWN -> "cannot"
        code != null && soon(code) -> "failed"
        back && code == null -> "unticked"
        else -> "closed"
    }
}
