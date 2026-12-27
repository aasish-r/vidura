# English, or another language?

While Vidura works in English (#183), a sentence that is clearly in another language is kept word for word and nothing is made of it. So an English sentence must never be taken for one.

`set.jsonl` was written in two rounds by somebody who had seen neither the rule nor its words. `is: "english"`: English as people type it, with names, dishes, films, places and slang from everywhere. `is: "other"`: any other language, `tablet` where it is about a medicine. Everybody in it is invented.

`packages/assistant/test/other-tongue.test.ts` plays all of it, and every sentence of the other sets that is marked as English. The first round has been used to mend the rule, and part of the second too. **For a new figure a new round is needed.** Measured on the second round before it was used: 298 of 300 English sentences passed.
