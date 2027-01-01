# 136. A medicine and an hour are the request

Over since 1 January 2027, by [255](255-a-medicine-is-a-repeating-task.md): there is no card and no "Right" any more. An hour that was not said is still asked.

*Since 27 December 2026 only the AI reads what a person says ([226](226-one-road.md)). A medicine goes onto a card with its hours, and nothing of it is on record before "Right".*

**Who had to choose:** a simulated person said no to the model, then said "thyroid tablet at 6 before breakfast and BP tablet at 9 after breakfast". She was told twice that it is kept, and nothing would have rung. The lead's rule since: a medicine and an hour are the request, whoever begins the sentence and with whatever word.

## The choice

- **Understood word for word:** it is filed, and it is said when it rings.
- **Not wholly understood** ("for 5 days", "every other day", "thyroid and BP tablet", "Amma's and mine"): nothing is filed. The question rings at the hours that were said, and each button says what it does: "06:00, every day".
- **A no, a stop, a skip, an errand, or something that is over:** no medicine rings and none is asked about.
- **A meal chooses between the two hours a number can be, and only where one of them fits:** breakfast 4 to 12, lunch 10 to 17, dinner 17 to 24. "12 after dinner" fits neither and is asked. A meal with no "before" or "after" beside it decides nothing: "and dinner at 9" is no hour of a tablet.
- **How much is never when.** A number beside a unit, a tablet or a length of time is no hour, on no path: `amount.ts` is the only place that says so, and the filing, the question, its buttons and the check of what a model read all ask there. A test with made-up sentences holds it: no hour that nobody said, and never more hours than were said.
- **A meal and a part of the day that contradict each other** ("in the evening at 6 before breakfast") are asked, with both hours. A word for the clock (am, pm, 18:00) stands above a meal.
- **One gate (`gate.ts`).** It takes the sentence apart: the asking ("don't let me forget" is one), the days (`rhythm.ts`), an end, one date, what is refused, and **what is left over**. It is the leftover that decides, and no list of exceptions. Without a leftover it is filed, and the line says the whole rule: "every day but Sunday". With one, nothing is filed, and the question names it in the person's own words: "I did not understand “unless I fast”."
- **A button says all that it files:** "06:00, every day", "every day until Sun 27", "Wed 23 at 06:00". On a locked phone a question with a leftover has no button, because nothing of it may be named there.
- **A medicine is filed once only when one date was said.** An hour of today that has passed is not filed for today: that is said, and tomorrow and every day are offered.
- **A no files nothing and offers nothing,** and says that nothing rings.
- **Of two medicines one is refused:** only the other is asked about. Where nobody can tell how far the no reaches, both names are offered and none rings.
- **A no counts where it stands beside the medicine.** "Skip breakfast and take the thyroid tablet at 6" and "but not on Sunday" are asked. "9 baje, mat lena" has nothing of its own to refuse, so it stays a no.
- **Whoever asked to be reminded is never left with "kept".** With no hour it stands on the list, and the line is "This does not ring yet. When shall I remind you?"

`evals/medicines` counts it. One wrong hour, one silence or one ring after a no fails the run.

## Weighed

1. **Wait for a model.** Whoever says no would have no medicines. And a missed tablet does not wait for a connection.
2. **File what was understood and leave the rest out.** Then "for 5 days" becomes for ever, and a second tablet is lost without a word.
3. **Ask about every hour.** Safe, and one question too many for the sentence that said everything. Chosen only where something is open.

## Meals in the languages of India

A word may decide an hour only when two independent sources give it as that meal. Looked up on 22 December 2026. **No native speaker has read this list.**

| | Decides | Only says that there is a meal, so the hour is asked |
| --- | --- | --- |
| Hindi | नाश्ता, कलेवा; लंच, दोपहर का खाना; रात का खाना, ब्यालू | खाना, भोजन |
| Telugu | the word for noon or night before భోజనం | అల్పాహారం, ఉపాహారం, టిఫిన్, భోజనం |
| Tamil | காலை, மதிய, இரவு before உணவு | டிபன், சிற்றுண்டி, உணவு, சாப்பாடு |
| Bengali | নাস্তার, সকালের নাস্তা, প্রাতরাশ; দুপুরের, রাতের before খাবার | খাবার, খাওয়ার |
| Marathi | नाश्ता, न्याहारी; दुपारचे, रात्रीचे before जेवण | जेवण |
| Gujarati | શિરામણ, સવારનો નાસ્તો; બપોરનું before ભોજન, રાત્રિભોજન | નાસ્તો, ભોજન |
| Kannada | the word for morning before ಉಪಾಹಾರ or ತಿಂಡಿ, ನಾಷ್ಟಾ; the word for noon or night before ಊಟ | ತಿಂಡಿ, ಉಪಾಹಾರ, ಊಟ |
| Malayalam | പ്രഭാതഭക്ഷണം, പ്രാതൽ; ഉച്ചഭക്ഷണം; അത്താഴം, രാത്രിഭക്ഷണം | ഭക്ഷണം, ആഹാരം |

- **Weaker than the rest:** for lunch and dinner in Telugu, Bengali, Marathi, Gujarati and Kannada, the pair of words was mostly in one source. There the word for noon or night decides, and it is one that we read already. The Kannada ನಾಷ್ಟಾ is in one source as well.
- **नाश्ता** is also a light snack. Both sources give breakfast first, so it decides, but "शाम का नाश्ता" does not become breakfast.
- **The others in the right column** are a snack at any hour. A tablet at six in the morning in place of six in the evening is worse than a question.

Sources: the translation tables of Wiktionary, the phrasebooks of Wikivoyage, the dictionaries at dsal.uchicago.edu (Caturvedi, Gwynn, Fabricius, Tamil Lexicon, Biswas, Berntsen), alar.ink, olam.in, sentences on tatoeba.org, and for "before" and "after" the medicine pages of two Indian hospitals in each language.

## What would change our mind

A native speaker who reads the list and says otherwise. A sentence in `evals/medicines` that rings at a wrong hour. Or people who are asked so often about "tiffin" that they stop answering.
