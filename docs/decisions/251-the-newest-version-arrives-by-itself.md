# 251: The newest version arrives by itself, also where no window is ever closed

**1 January 2027. The owner saw the version from before on a phone,** hours after the newer one was online, and after loading the page again. It looked as if the devices did not match.

Held by: `apps/web/e2e/newest.spec.ts` "one window: half a sentence stays", "two windows: each goes on whole", "with no connection the old one opens", "a mail reading goes on to its end", "whoever opens it gets the next one", "whoever comes back to a window gets it", "with a form open, or a key on the page", "under their eyes", "a mail reading is not broken off", "loaded once and not again and again", "the one behind keeps its files", "asks for it again"

## What was wrong

The files of a new version were fetched and then waited until every window of Vidura was closed. A load does not count as closing. On a phone nobody closes windows, so it could wait for ever.

## The choice

- **The new files are in charge as soon as all of them are here.** From then on every load of the page is the new version. This alone gets the browsers out that stand on 2f5c629b8 or 14143a192: their pages cannot be changed any more, and the file that keeps the files can.
- **A window that is open stays what it is until it is loaded,** and goes on with its own files. They are cleared away only when a single window is open and says that it is of the new version, and never while another version is being fetched.
- **A page tells by its files whether it is the newest.** It names them, and the keeper of the files says whether they are its own. No number has to be raised by hand.
- **The page loads itself anew only where nobody loses anything:** just opened or just come back to, not touched since, for twenty seconds at most; nothing typed, spoken, open or being read, and everything written. Pages that may do so are named one by one. Whatever shows a key, or lets somebody in, is not among them.
- **Otherwise one line says it:** "A newer Vidura is here." with "Open it". Half a sentence in the say bar comes back after it. Words in a form would not, so then it says that first, and loads nothing.
- **Once for each version.** A load that did not bring it is not tried again by itself.
- **Coming back to a window asks the site,** once a minute at most, for the one small file it asks for at every load already.

## Two windows of different versions

It could happen before (a window that was too old let the new one in), and is more usual now. One window at a time holds the records, and a version that finds records of a later form leaves them alone and says so. Keys lie with the records and under the same lock. The words in the say bar lie in a place of each window's own.

## Weighed

- **Let the new files load the old windows too.** The old pages would be new after one opening and not after two. But nobody can ask an old page what is open on it, and it may be a key on paper that is shown once, or a file being read. So on those two versions the first opening fetches, and the one after it shows.
- **Ask the site for the page each time, and use the kept one without a connection.** Then every opening waits for the network, and a slow one shows nothing for seconds.
- **Keep waiting, and ask for closing all windows.** That is what the owner ran into.

## Four questions

What new can be read, and by whom: nothing. Who could misuse it: whoever can change our site could do so before, and a changed version now arrives sooner; so does a mended one. What stops them: what stood there before, the policy for scripts and the owner's own click for going online. What happens when it fails: the window stays what it is and works.

## What would change our mind

Somebody who loses something by a load that they did not ask for, or a line that stands there so often that nobody reads it.
