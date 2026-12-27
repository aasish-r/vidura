# 228: The AI says that a sentence is for others, and the phone finds for whom

**27 December 2026, for [#169](https://github.com/aasish-r/vidura/issues/169), after [226](226-one-road.md).** It goes with the switch of groups (`packages/engine/src/shelves-on.ts`), on since that day.

Held by: `packages/assistant/test/shelf-said.test.ts` "is about the group", "done as it stands, and without a group", "a medicine and a sum of money stay"; `packages/engine/test/shelf-say.test.ts` "the model hears of no group", "a group that nobody named is none", "half a sentence is not shared in silence", "one person is asked by name"

## Why

Sentences about groups were read by patterns. Since only the AI reads what people say, nothing read them any more: "Ask Neha to take the gas bill" would have been a task of one's own, and no phone would ever have said "Something new in Flat 402". The owner wants no patterns.

## The choice

**The AI gives the ordinary act, as if there were no group, and beside it a field `shared`:** what is to happen (put, tell, ask, take, give, done, copy, list, call), whom the sentence names, and the bare things. **The phone does the rest:**

1. Is this person in a group? If not, the field is dropped and the act stands alone.
2. Which group is meant, by the order of [212](212-sharing-between-people.md): named, or where the thing stands, or the only one. Everything else is asked. The AI never chooses.
3. **The word for the group or the person has to stand in the sentence,** letter for letter. A group that the AI made up is none.
4. A thing that does not stand in the sentence ("add that to our list") is shown, and goes only after a tap.
5. Medicines, health, money and secrets do not go, by the check that was there before, and also when the AI marks the act as a medicine or gives a sum.

One sentence that is partly for a group shares nothing: it is filed as one's own, with one Undo, and Vidura says so.

## What leaves the phone

**Nothing more than without groups.** The instructions are the same for everybody, so not even whether somebody is in a group can be read from a request. The names of groups, who is in them and what stands there never go. What was said in the last half hour goes along as always, but after a sentence for a group only the person's own words do, and not Vidura's answer, because that names the group.

## The four questions

- **What new can be read, by whom.** Nothing.
- **Who could misuse it.** Words that somebody pastes could try to have something shared. It needs a name that stands in the sentence, and the line says with whom it is, with Undo. What others wrote in a group is still never read by a model.
- **What stops the rest.** The checks above are code on the phone.
- **What happens when it fails.** The act is filed as one's own.

## Weighed

- **Keep the patterns for groups alone.** They need no connection. Turned down by the owner for everything that reads sentences.
- **Tell the AI the names of the groups.** It would find "the flat" more surely. But the names of other people's circles would leave the phone with every sentence.
- **The instructions about groups only for whoever is in one.** Shorter for all others, and each request would show who is in a group.

## Not checked

What the real AI answers. The sentences for it are s1 to s12 in `evals/road/more.jsonl`; asking it costs money, so the owner says yes first. Without a connection a sentence for a group waits like any other.
