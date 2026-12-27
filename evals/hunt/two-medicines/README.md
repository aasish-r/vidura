# Two medicines in one sentence (23 December 2026)

Plays sentences that name two medicines on the real engine and prints how often each would ring in sixty days. A reading written by hand may stand behind the sentence, after ` ## `. No model is called. It judges nothing, and it was used to lay two versions beside each other.

    node evals/hunt/two-medicines/play.mts <checkout with its packages> <a file with one sentence a line> [1: a BP tablet is there already]

`sentences.txt` holds what was tried that day, together with some printed results; pick the sentences you want into a file of your own.

`show.py <folder>` prints only the sentences that differ. It wants the folder of that day: `all.base` and `all.new` as `play.mts` printed them, and the sentences in `all/paa` and `all/pab`. The people and tablets are invented.
