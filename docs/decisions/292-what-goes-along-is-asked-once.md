# 292: Whether something goes along on a trip is asked once

**The owner, 2 January 2027:** "Build the missing pieces as you suggested." (When somebody is away, their own things find another day, and what stays is named.)

Held by: `packages/core/test/room-for-work.test.ts` "nobody knows whether the run goes along", "they said that it goes there too"; `packages/engine/test/room-for-work.test.ts` "the next trip moves it by itself", "on the way it is no clash and stays"

## The choice

- **A run can be done in another town, or it cannot, and only they know.** Nothing is guessed from its name. It is asked in its own line, and until they answer it stays where it stands.
- **The answer is kept with the plan on the thing itself,** in the field `afar`: false does not go along, true does, missing is not known. The next trip then knows it. The one Undo takes it back too. An older version ignores the field and asks nothing.
- **What does not go along moves to the nearest free day at the same hour,** the day before rather than the day after, and never to a day that has its turn already. Nothing else moves for it. Without such a day it is left out.
- **Something fixed stays, and they decide:** "Join on the way" or "Leave it out". Sleep and meals are asked about never.

## Weighed

- **Move everything that is theirs.** It would fill the days before a trip with things they can do there.
- **A list of what can be done anywhere.** It would be a guess about one person's life.
