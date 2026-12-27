# Medicines, played blind

355 scenes with 437 sentences, written for the reading of 26 December 2026 (64193e2d beside 883b9ade). Invented people only. The report is on issue 1.

    evals/hunt/blind-0526/run.sh <checkout after> <checkout before> <an empty folder for the results>

Each checkout needs `npm ci --ignore-scripts` of its own. It writes one text for each set, without a model (`alone-*`) and with one (`model-*`). They have to be read: nothing here judges.

- `plays.mjs` (1 to 210) was fixed before any answer was seen. `plays2`, `plays3` and `plays4` (301, 401 and 501 on) follow up what it showed. All of them have been read by now, so they are practice and no longer a blind test.
- `reads.txt` and `reads2.txt` hold, for each sentence, what a sensible model would read. Written by hand; no model is asked.
- In the texts, `«…»` is what the person means, `-` is silent now, `+` rings now, `?` in front of a ring means only after an answer, `*` is what was filed, and `OLD` is the version before, where it differs.
- `NO SUCH BUTTON` means that the button a scene wanted was not offered. After a mend the labels may be others, so look at those scenes first.

| In the report | Scenes |
| --- | --- |
| A, "ammas" taken for mine | 64, 159, 206, 372, 385, 401, 402, 404 to 406, 409, 435, 501. Right: 303, 403, 502 |
| B, both hours end | 326, 508. Right: 503 to 505, 507 |
| C, hers given, mine marked | 62, 305, 306, 407, 408. Right: 307 |
| D, 10:00 becomes 22:00 | 194, 418, 430. Right: 332 to 334, 427 to 429 |
| E, "she had it" | 80, 311, 361, 423, 511 |
| F, a mistake taken back | 7, 8, 162, 192, 345, 356, 368, 375, 378, 422, 513, 514 |
| G, noted and not marked | 16, 27, 51, 74, 184, 209, 342, 362, 424 |
| H, I, half a tablet, both of us | 39, 341, 72. Right: 420, 421 |
| J, tomorrow meant, today offered | 99, 130, 186, 202, 321, 371, 381, 386, 431, 432, 519. Right: 14, 322, 415 |
| K, only at night | 370, 517, 518. Right: 325, 388 |
| L, her night tablet | 69, 310 |
| M, a new rhythm | 32, 33, 113, 210, 331 |
| N, "Today." | 79, 327, 413. Right: 411 |
| O, "I found nothing about" | 54, 174, 302, 410 |
| A course that gets no hour | 71, 94, 96, 110, 121, 334, 336 |
