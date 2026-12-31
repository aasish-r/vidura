# Trying the mail of your bank for the first time

For the owner. About ten minutes, in Chrome on a computer. **No real mailbox has ever been read by Vidura.** All we have shown, we have shown with invented mails.

## At Google

The project *Vidura mail* and its web client are made already, so there is nothing to make. Please look at two things at [console.cloud.google.com](https://console.cloud.google.com), with **Vidura mail** at the top of the page:

1. *Google Auth Platform → Audience* says **In production**. In *Testing* the leave ends after seven days.
2. *Clients → Web page* has `https://vidura.day/m` under *Authorised redirect URIs*, letter for letter.

## Before

It is switched on for everybody in a browser, at `https://vidura.day` only, once the version is online. Then `curl -sI https://vidura.day/m | grep -i content-security` names `gmail.googleapis.com`; the same for `https://vidura.day/` must not. To switch it off again, `mail` in `apps/front/google.json` is made empty.

## Your try

| | You do | What should happen |
| --- | --- | --- |
| 1 | *You*, *What Vidura reads* | A row *Mail*, with *Connect* |
| 2 | *Connect*, read what is said, *Go on to Google* | Google asks which account |
| 3 | Google says that it has not checked this app: *Advanced*, then go on | One box: to see your mail. Google has no smaller leave. **Tick it** |
| 4 | *Continue* | Back in Vidura, which reads and says how far it is, about 55 mails a minute. The other pages can be used; keep the window open |
| 5 | Open the bell | "HDFC wrote to you", or another bank, and whether the account is yours |
| 6 | *Yes, mine* | How many entries came |
| 7 | *Track*, all entries. Hold five of them against your bank's app | **Every sum is right.** "Why do you think this?" shows the sentence of the mail |
| 8 | Say "Paid 600 for dinner" about a payment that stands there | It stands once, and the answer says that the bank has it already |
| 9 | *Stop reading mail*, *Take them out* | All of it is gone, and "Google has taken the leave back" |

**One wrong sum ends the try.** Tell us what kind of mail it was. Please send no mail and no picture of the page: your payments are on it.

## If it says something else

| You see | What it means | Who |
| --- | --- | --- |
| At Google: `redirect_uri_mismatch` | The address differs by a letter or a stroke, or Google does not know it yet | You |
| "I found no mail from a bank ..." | Your bank writes to another address, or not at all. What helps stands beneath it | You |
| Mails that "I could not read for certain" | A wording that no rule knows. Tell us the bank and what the mail was about, in your own words | V2 |
| "Google sent an answer that this window did not ask for" | More than ten minutes went by at Google, or it came back in another window. Tap *Connect* again | You |
| "... before the end. What I read is kept" | It names what stopped it: Google's limit, the line, or the leave. Tap *Read new mail*, and it goes on from there. After a quarter of an hour it stops by itself | You |
| Step 1 shows no such row | The version is not online yet, or this is not `vidura.day` | The lead |

## Good to know

- **A hundred people in all** can say yes before Google has checked the project, and no place is given back. Please try with one account.
- **The app on the phone does not read mail yet** ([google.md](google.md)). What was read in the browser stands on the phone too.
