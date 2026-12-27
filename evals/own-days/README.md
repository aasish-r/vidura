# Questions about one's own days

What somebody asks after they have told their week: "What do I have today?", "Am I free on Friday?", "When is the dentist?" (issue 153, proposal 080). The first 32 are the architect's; then the ten most usual ones in Hinglish, Hindi and Telugu. No native speaker has read the Hindi and Telugu ones.

Told before each: "Dentist on Friday at 5 pm", "Write the report, 3 hours, by Friday", "Call Amma tomorrow at 6 pm" and "I work Monday to Friday, 10 to 6", on a Monday morning, without a model. `line` is the whole answer. `own`: it is answered in a way of its own, with a page or a plan.

`packages/engine/test/own-days.test.ts` plays all of them, and `evals/hunt/same-sentences.mts` takes them along. Do not add a sentence that the rules were written for after they failed on it somewhere else: put it into the test.
