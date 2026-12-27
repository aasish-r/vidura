# Eighteen people to try Vidura on

All of them are invented. They exist so that an agent or a teammate can *play* one honestly and tell us where Vidura loses them. They are not a claim about anyone's country or illness; before trusting a finding that rests on culture or health, ask a real person.

| Who | Where, age | Language and comfort | Why they are here |
| --- | --- | --- | --- |
| [Grace](grace.md) | Nairobi, 34 | English and Swahili, quick with a phone | Freelancer, uneven income, money arrives by SMS and never by mail |
| [Ingrid](ingrid.md) | Bergen, 52 | Norwegian, fluent English, careful | Sceptic about AI. Reads the small print first |
| [Dani](dani.md) | Chicago, 31 | English, some Spanish, impatient | Left three productivity apps. Works nights |
| [Rosa](rosa.md) | Guadalajara, 47 | Spanish, a little English | Cares for a father who cannot say yes for himself |
| [Nadia](nadia.md) | Leeds, 27 | English, some Bengali, able | Ulcerative colitis. Good weeks and lost weeks |
| [Kabir](kabir.md) | Kolkata, 19 | Hindi, Bengali and English in Latin letters | Student, little money, a slow phone, tests limits for fun |
| [Shanta](shanta.md) | Pune, 71 | Marathi, Hindi, some English, low comfort | Her daughter set the phone up. Largest text size |
| [Thiago](thiago.md) | São Paulo, 38 | Portuguese, some English | Shares everything with his wife |

Ten more came on 27 December 2026. The first real ones are friends and family in India, so these live there. They differ most in how they use it.

| Who | Where, age | Language and comfort | How they use it | Why they are here |
| --- | --- | --- | --- | --- |
| [Padma](padma.md) | Hyderabad, 44 | Telugu and English in one breath | Every day, five weeks | Runs a house of five and a chit fund, all in her head |
| [Leela](leela.md) | Chennai, 63 | English, reads everything | Every day, a month | Retired from a bank. Every rupee has a place. Her husband's tablets |
| [Farhan](farhan.md) | Bengaluru, 29 | English, no capitals, expert | Every day, six weeks, phone and laptop | Looks for the place where it breaks |
| [Joseph](joseph.md) | Kochi, 58 | Short English, thick fingers | Now and then, with weeks between | Drives an auto rickshaw. Gaps must not be held against him |
| [Sameer](sameer.md) | Pune, 33 | English, by ear | Two weeks | Blind. Gets no picture, only what is read aloud |
| [Kavya](kavya.md) | Mumbai, 30 | English, short | Two weeks, with nights | Wants her flat in it. Day and night the wrong way round |
| [Imran](imran.md) | Lucknow, 41 | Hindi in Latin letters | Four days, then stops | Wants a shop's ledger. Is he told that this is none? |
| [Sneha](sneha.md) | Mumbai, 26 | Hinglish, quick | Once, four minutes | Tapped a link in a chat |
| [Baldev](baldev.md) | near Jalandhar, 76 | Reads English letter by letter | Once, perhaps twice | Wants to tell his grandson that he tried |
| [Devika](devika.md) | Bhopal, 38 | English, plain | Two weeks, then a month of nothing | Grieves, and looks after her mother's tablets |

## Playing one

1. Read the whole file, then put it away. Act from it; do not quote it.
2. You know only what this person knows. You have not read the philosophy, and you do not know the names of the screens.
3. **Keep the clock.** After each screen say what you noticed, what you think it wants, and how you feel in one word. If it takes longer than the person's patience, stop. Quitting is a result, not a failure of the test.
4. Be bored where they would be bored. Do not explore to be helpful. Do not forgive because it is new.
5. Type the way they type. Interrupt yourself where the file says so: put the phone down in the middle of something and come back to it.
6. Never invent a feature to make a task work. If you cannot find it in the time they would give it, write "not found".
7. Score with [`docs/design/usability-test.md`](../design/usability-test.md) before you discuss anything.

An agent playing a person is good at finding dead ends, broken promises and confusing words. It is bad at boredom, delight and trust. Treat its scores for those as a guess, and test with people.

## A week each, or a story with dates

The files of the first eight hold one week with Vidura, as this person would live it: what they want from it on the first day, what they say in their own words, what goes wrong, and when they would stop. It never says where a button is. [`evals/personas`](../../evals/personas/README.md) is the stage where an agent plays it: it sees the screen and hears what a screen reader says, and never the code. Dani, Rosa and Thiago also get a second device on one of the first days; whoever plays them hears of it only on that day. The five tasks are for a session with somebody watching; whoever plays the week does not get to see them.

The ten have "Their time with Vidura" in its place: days with dates, over weeks or for one evening. "In between" holds what they say to it in passing on days that nobody plays. The stage says it for them, and they hear of it on the next day that is played. They have no five tasks and no starting records: everybody begins on an empty Vidura.

## The records

Each file of the first eight ends with starting records in one JSON block, in the shape of R6's draft model: `things`, and `happenings` with `effects`. Money is a whole number of the smallest unit with its currency (`"n": 45000, "unit": "kes.cent"` is KSh 450). `now` is the moment the test starts. Use the block for the tasks marked **with records**. The tasks marked **first open** start from an empty Vidura. `spikes/r7/r7.test.mjs` checks that every block parses, points at things that exist, and balances.
