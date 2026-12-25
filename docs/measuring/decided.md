# Knowing how Vidura is used, without looking at anybody

The owner asked for this on 22 December: how many people use Vidura, how active they are, how they come, why they stay or leave, which parts they use and on which phone, what it costs in all, per person, per request and per kind of request, what they ask for that we do not have, and what they say about it. The owner calls it critical and wants it thought through deeply.

Vidura also promises that nobody but the person reads their life. Both hold. Where they pull against each other, find the design that gives the answer without the data, and say plainly which question then stays open.

## Decided by the lead

1. **Start from decisions.** A number is collected only if it is written down which decision it changes, and at what value. Everything else is left out.
2. **Three sources, kept apart.**
   - *What the servers need to know anyway:* model calls by kind with tokens, cost, time and errors; storage; requests. No consent is needed for what runs and pays for the service, but it stands in the public list.
   - *What only the device knows:* which parts are used, whether somebody came back, where they gave up. The device counts for itself and sends a small, coarse summary, at most once a week, **only after a yes** to a question asked in plain words with two equal answers. A no costs nothing and is not asked again.
   - *What people tell us:* a wish, praise, a complaint, an answer to a short question. Sent only by their own tap, after they saw the exact words.
3. **A summary has no name on it:** no id of a person, vault or device, no exact time, no free text. That somebody uses the health part says something about their health, so parts are never tied to a person, neither by us nor by a table that could be joined later. Staying is measured by the device saying "joined in week W, used in week N", not by following somebody.
4. **Cost per person** comes from counts the vault already keeps for its limits (tickets by kind), times the average cost of that kind at the relay. The relay goes on not knowing who asks.
5. **Small groups are not shown.** With ten testers almost every split points at one person. Choose the smallest group, and say on the board page what cannot be known yet and what to ask the testers instead.
6. **Wishes.** When Vidura cannot do something that is asked, it says so, and may offer once: "Shall I tell the people who make Vidura?" It shows the words, shortened and masked, and the person can change them. Nothing is sent by itself. Similar wishes are grouped, with a count, the phone they came from and a few examples.
   **Never offered, sent or counted:** anything about danger, care, medicine, a sealed fact, or another person's harm, and nothing that the guardrails declined as misuse.
7. **No tracker of anybody else** in the page or the app, no advertising id, no fingerprinting, no address kept.
8. **The list of all that is counted is public** and stands in the app too, in words anybody understands. A test fails when something is sent that is not on the list.
9. We never write "anonymous". We say what is sent and what is not.
10. **Real numbers never go into this repository,** and neither does anything about what Vidura costs, earns or may be sold for, estimates included. That is the owner's, on a private page.
