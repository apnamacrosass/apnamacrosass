# My life: planner, money, sleep, food, clothes and care

Part of the website since December 2026. All pages are static files; nothing runs on a server.

## What was there before (audit)

| Area | Finding | Consequence |
| --- | --- | --- |
| Architecture | Static pages, ES modules, no build step for the code, `tools/build.py` fills menus, search data, security rules and the offline list | The life pages use the same way: one page per part, small modules, no new library |
| Existing helpers | `js/kit.js` (nodes, tabs, files), `js/journal/vault.js` (tested encryption), `js/tools/xlsx.js` (Excel), `js/data/countries.js` (195 countries with currency), `js/currency.js` | Reused, not copied |
| Design | Three backgrounds (black, white, light blue), Inter and Archivo, tokens in `css/pages.css` | Kept; own styles stand in `css/life.css` and one file per part |
| Privacy | No login anywhere, the diary encrypts on the device | The same for all entries of the life pages |

## How it is built

| Page | Part | Code |
| --- | --- | --- |
| `life.html` | Today: 24-hour clock, checklist, money, sleep, week, goals | `js/life/today.js`, `dial.js`, `charts.js`, `quick.js` |
| `planner.html` | Week, month, proposal, check, calendar file | `js/life/planner.js`, `build.js`, `ics.js` |

Shared: `types.js` (data model), `store.js` (saving), `plan.js` (time), `local.js` (country, currency, measures), `words.js` (languages), `frame.js` (start, messages), `settings.js`, `excel.js`.

## Data model

Every record has an `id` such as `block:…`, `made` and `stamp` (milliseconds). `js/life/types.js` describes the fields of each type and is the only way in: `check()` drops unknown fields and refuses wrong values.

| Type | Meaning |
| --- | --- |
| `me` | Country, currency, language, measures, and, only if given, age, body and diet for reference values |
| `day` | Ticked tasks, sleep, mood, meals, exercise, water, diary of clothes of one day |
| `block` | A piece of the timetable: weekdays or one date, every n weeks, way, reminder |
| `task` | Something that comes back every n days, up to 20 times a day |
| `money`, `bill`, `month` | Single payments, monthly payments, the plan of a month |
| `goal` | Number, unit or currency, day, progress |
| `wear`, `outfit` | Clothes and combinations |
| `meal`, `price` | Own meals and own prices of a country |

## Threats and what is done

| Threat | Answer |
| --- | --- |
| Somebody reads the storage of the browser | Records are encrypted with AES-GCM; with a password the key is derived from it (PBKDF2), without one the key lies on the device as a key that cannot be exported |
| A forgotten password | Cannot be recovered; the page says so before it is set and offers a copy |
| A copy or an import file from somebody else | Every record passes `check()`; pictures only as JPEG, PNG or WebP; file size limited; strange names such as `__proto__` are dropped |
| Text of the visitor becomes code | Texts are only written as text nodes; the pages allow no inline scripts |
| Data leaves the device | The only outside requests are named in the security rule of each page. Entries are never part of a request |
| Storage is full or not allowed | The page says that entries are lost when it is closed, and offers a copy |
| Two open windows | Changes are passed on; the newer record wins |

Limits: whoever can use the unlocked device can read the entries if no password is set. Reminders ring only while a page is open; for real alarms the timetable is saved as a calendar file.

## Tests

`node tools/life/test.mjs` tests the data model, time, 360 proposals, the calendar file and the translations. `node tools/life/words.mjs hi --list` shows texts without a translation. The flows (entries, password, copy, deletion, two windows, no storage, other countries, Hindi) are tested in a browser before every release.

## Sources

| What | Source |
| --- | --- |
| Hours of sleep | [AASM, adults](https://aasm.org/advocacy/position-statements/adult-sleep-duration-health-advisory/), [AASM, children and teenagers](https://jcsm.aasm.org/doi/10.5664/jcsm.5866), [National Sleep Foundation](https://www.thensf.org/how-many-hours-of-sleep-do-you-really-need/) |
| Height of the sun on the clock | Own calculation from date and place (usual formula for the declination of the sun) |
| Exchange rates | [open.er-api.com](https://www.exchangerate-api.com/docs/free), without internet the dated file `data/life/rates.json` made from [currency-api](https://github.com/fawazahmed0/exchange-api) (CC0) |
| Calendar file | RFC 5545 |
