# 072 · A dark theme made from roles

22 December 2026 · R7 · accepted by the lead on 22 December

**The choice.** Colours are named by what they do, in `docs/design/tokens.json`, with a light and a dark value each. The app follows the phone's setting and has no switch. Sleep stays the darkest thing on the page in both themes.

| Option | For | Against |
| --- | --- | --- |
| Invert the light theme | No design work | Sleep turns white, and "dark is sleep" is the first thing the day teaches |
| Light only | One look to get right | People check tomorrow in bed. Dani opens it at 02:00 |
| **By role** | Meaning survives. Contrast can be tested | The screens' one black has to be split into five names |

**Why.** Every pair was tested in the trial. Eight screens were repainted and looked at.

Held by: `apps/web/test/look.test.ts` "sleep is the darkest thing"

**What would change our mind.** On a real OLED phone at night, `sleep` cannot be told from the page, or the hairlines glare.
