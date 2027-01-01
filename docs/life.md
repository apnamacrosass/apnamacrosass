# My life: planner, money, sleep, food, clothes and care

Part of the website since December 2026. All pages are static files; nothing runs on a server.

## What was there before (audit)

| Area | Finding | Consequence |
| --- | --- | --- |
| Architecture | Static pages, ES modules, no build step for the code, `tools/build.py` fills menus, search data, security rules and the offline list | The life pages use the same way: one page per part, small modules, no new library |
| Existing helpers | `js/kit.js` (nodes, tabs, files), `js/journal/vault.js` (tested encryption), `js/tools/xlsx.js` (Excel), `js/data/countries.js` (250 countries and territories with currency), `js/currency.js` | Reused, not copied |
| Design | Three backgrounds (black, white, blue), Inter and Archivo, tokens in `css/pages.css` | Kept; own styles stand in `css/life.css` and one file per part |
| Privacy | No login anywhere, the diary encrypts on the device | The same for all entries of the life pages |

## How it is built

| Page | Part | Code |
| --- | --- | --- |
| `life.html` | Today: 24-hour clock, checklist, money, sleep, week, goals | `js/life/today.js`, `dial.js`, `charts.js`, `quick.js` |
| `planner.html` | Week, month, proposal, check, calendar file | `js/life/planner.js`, `build.js`, `ics.js` |
| `budget.html` | Plan of a month for seven kinds of life, amounts by purchasing power, days of the month, bills, prices, goals | `js/life/budget.js`, `budget/` |
| `nutrition.html` | Plate, own needs by country, meals, foods, nutrients, what food costs in every country, every age | `js/life/nutrition.js`, `nutrition/` |
| `wellness.html` | Breathing, nights, sleep plan, breaks, exercises, mood, help numbers | `js/life/wellness.js`, `wellness/` |
| `grooming.html` | 20 drawn guides with a clock, routine, ingredients, haircuts, barbers, products | `js/life/grooming.js`, `grooming/` |
| `wardrobe.html` | Figure dressed for the weather, warmth of clothes, own clothes, lists, dress codes, care signs | `js/life/wardrobe.js`, `wardrobe/` |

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
| Data leaves the device | The only outside requests are named in the security rule of each page (`tools/security.py`): exchange rates (a list for everybody, asked for when a page with money opens, kept for twelve hours); on the clothes page a place name and the weather of that place; on the hygiene page a place name and a product name. Places, weather and products are asked for only after a press. No request carries cookies or the address of the page, and nothing that was saved is ever part of one |
| A wrong number harms somebody | Reference values come from official tables with their name and year. Nobody gets a weight goal or a calorie deficit. Under 18 there are no gram or calorie targets and no shop links. Illness, pregnancy and help in danger lead to professionals |
| An outside service fails or answers nonsense | Every answer is checked before it is used; the page says what failed and works on with the dated files |
| Storage is full or not allowed | The page says that entries are lost when it is closed, and offers a copy |
| Two open windows | Changes are passed on; the newer record wins |

Limits: whoever can use the unlocked device can read the entries if no password is set. Reminders ring only while a page is open; for real alarms the timetable is saved as a calendar file.

## Files with data

| File | Made by | Content |
| --- | --- | --- |
| `data/life/rates.json` | `tools/life/rates.mjs` | Exchange rates for visitors without a connection, with their date |
| `data/life/ppp.json` | `tools/life/ppp.mjs` | Purchasing power of 195 countries (World Bank) |
| `data/life/foods.json` | `tools/life/foods.py` | 151 foods with 22 values each (USDA Standard Reference 28) |
| `data/life/needs.json` | `tools/life/needs.py` | What a person needs in a day: ICMR-NIN, EFSA, National Academies, WHO |
| `data/life/foodcost.json` | `tools/life/foodcost.mjs` | A healthy day in 243 countries and territories, 1180 measured prices in 70 of them, and how every other price is estimated |
| `data/life/words/hi.json` | by hand | Hindi, key = English text |

An estimated price is the usual share of a healthy day (middle of all countries with a measured price) times the cost of that day in the country. Tried out by leaving out one country after the other, half of the estimates are closer than 40 percent, one in five is off by double. The pages say so and mark every estimate.

## Tests

In `tools/life/`: `test.mjs` (data model, time, proposals, calendar, translations), `test-budget.mjs`, `test-wardrobe.mjs`, `test-wellness.mjs`, `test-grooming.mjs`, `test-nutrition.mjs`. Run one with `node tools/life/NAME`. `node tools/life/words.mjs hi --list` shows texts without a translation. The flows (entries, password, copy, deletion, two windows, no storage, failing services, other countries, Hindi, eight widths, three backgrounds) are tested in a browser before every release.

Last complete run, 1 January 2027:

| Page | Calculation (`tools/life/`) | In the browser | Wrong |
| --- | --- | --- | --- |
| Today and timetable | 38 checks | 40 | 0 |
| Money | 131 | 231 | 0 |
| Food | 27,536 | 729 | 0 |
| Sleep and mind | 8,844 | 262 | 0 |
| Hygiene | 2,904 | 460 | 0 |
| Clothes | 1,618 | 176 | 0 |

Also measured: no text without a Hindi translation on the seven pages, no fault in the automatic accessibility check (axe-core) in the states that were tried, no movement of the page while it loads, no missing file, and the voice of every page through a sound card.

Not tested: a real phone, Safari on an iPhone, a real screen reader, and the live exchange rates, because their server cannot be reached from the place where the tests run. The search for places and the product list were tried out with invented answers; the weather with the real service.

## Sources

| What | Source |
| --- | --- |
| Hours of sleep | [AASM, adults](https://aasm.org/advocacy/position-statements/adult-sleep-duration-health-advisory/), [AASM, children and teenagers](https://jcsm.aasm.org/doi/10.5664/jcsm.5866), [National Sleep Foundation](https://www.thensf.org/how-many-hours-of-sleep-do-you-really-need/) |
| Height of the sun on the clock | Own calculation from date and place (usual formula for the declination of the sun) |
| Exchange rates | [open.er-api.com](https://www.exchangerate-api.com/docs/free), without internet the dated file `data/life/rates.json` made from [currency-api](https://github.com/fawazahmed0/exchange-api) (CC0) |
| Calendar file | RFC 5545 |
| Food: what is in it | [USDA Standard Reference 28](https://www.ars.usda.gov/northeast-area/beltsville-md-bhnrc/beltsville-human-nutrition-research-center/methods-and-application-of-food-composition-laboratory/mafcl-site-pages/sr11-sr28/), public domain |
| Food: what a person needs | [ICMR-NIN 2020](https://www.nin.res.in/rdabook/brief_note.pdf), [EFSA](https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values), [National Academies](https://www.nationalacademies.org/read/25353/chapter/28), [WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet), energy [Mifflin and others](https://pubmed.ncbi.nlm.nih.gov/2305711/), sport [ISSN](https://pubmed.ncbi.nlm.nih.gov/28642676/) |
| Food: what it costs | [FAO](https://www.fao.org/faostat/en/#data/CAHD), [World Food Programme](https://data.humdata.org/dataset/global-wfp-food-prices), [India](https://fcainfoweb.nic.in/), [United States](https://www.bls.gov/cpi/factsheets/average-prices.htm), [Canada](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810024501), [United Kingdom](https://github.com/ONSdigital/cpi-items-actions) |
| Money, clothes, sleep, hygiene | The links stand beside the texts and in `data/life/*.json` |

Limits: the official tables were read from copies and search results where the original site could not be opened from the place where the page was made; the builders name the files. No native speaker has checked the Hindi texts yet.
