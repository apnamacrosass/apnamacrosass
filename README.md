# ApNamaCroSasS · 3D Green Energy AI Data Center

An interactive learning lab in the browser. A renewable-powered AI campus in 3D: solar, wind, substation, battery storage, data hall, GPU servers, networking and cooling. You can explore it, assemble a server, wire the systems together and run a simulated day of operation. The page also keeps the earlier explainers on chips, CPUs, LLMs, quantum computing, operating systems, the internet, encryption and GPS ("More tech").

The site is static (HTML, CSS, JavaScript, three.js). It needs no build step and runs without a backend. The included Node server is optional: it adds accounts, buying tokens through Razorpay, and live AI answers when you host it yourself.

## What works

| Area | What it does |
|---|---|
| 1 Home | Introduction, feature tiles, campus figures, energy path, saved progress. Beside the 3D solar system: a 3D energy chain from the Sun through solar, wind, grid and batteries to a data center, then to an algorithm on a CPU, cloud servers, an LLM on GPUs and a quantum computer. Day and night, narrated tour in English or Hindi, power ladder with solar panels needed |
| Sidebar | Every section in a left sidebar (a drawer on phones) |
| Universities and research | 60 sources: 20 world universities, 20 world research centres and 20 Indian government, power and university organisations with what they do and links to their official websites (no affiliation) |
| 2 3D lab | Four modes (Explore, Assemble, Connect, Simulate). Camera presets, free orbit, labels, transparent building, isolate selected, power, network and cooling flow layers, guided tour with narration, construction animation, operation animation |
| 3, 4, 7 Topic sections | Equipment cards by zone with "Show in 3D" and "Listen" |
| 5 Assembly | Drag parts (or tap, or pick from a list) onto slots. Wrong slot or wrong order shows a red or orange flash and a reason. Includes exploded view, transparent lid, hints, reset, progress and step list. Progress is saved in this browser |
| 6 Connections | 13 links (DC, AC, grid, battery, network, cooling). An invalid link flashes red. The system test fails with a reason until every link is made and the server is built |
| 8 Simulation | Solar, wind, battery, grid, IT and cooling power, GPU and CPU load, network, rack temperatures, PUE, renewable share, CO₂ avoided, status. Five scenarios, 24-hour charts. Every value is labelled as simulated |
| 9 Assistant | An offline guide that answers from the site's own data. A deeper answer from Claude where available (see below). Listen in English or Hindi. Voice input where available |
| 10 Question, then purpose form | Ask first, get an answer, then the purpose form opens. Validation included. It prepares an email or Instagram message; **nothing is sent or stored by the site** |
| 11 Library | All 47 components, with search and zone filters |
| GPU and CPU cloud | 54 GPUs and CPUs with a 3D model and a 30-second design video each, a server builder priced in tokens per hour, saved servers, compare, and a request by email or Instagram |
| Buy tokens | Token packs. With the server: account, balance, history and payment through Razorpay. Without it: example packs and an email or Instagram link |
| Semiconductor engineering (`semiconductors.html`) and humanoid robotics (`humanoids.html`) | 74 and 81 real projects, products and research robots: maker, country, photo with author and licence, how it works, parts and materials, how it is made where that is documented, uses, videos and official sources. Search and filters. Everything comes from `engineering/data/*.json`; after a change run `node engineering/tools/build.mjs`. More in `engineering/README.md` |
| Real engineering videos (`engineering-videos.html`) | 182 videos in six groups, from the channels of manufacturers, universities, museums and research institutes. The YouTube player loads only after a click |
| Robotics lab (`robots.html`) | 50 robots as original 3D learning models. Tap parts, follow colour-coded wires, a wiring quiz, seven build steps, a small command language that moves the robot, a deployment checklist and a practice mission. Wiring is typical for each robot type, not the maker's own drawings. Data in `js/robots/data.js`, models in `js/robots/build3d.js` |
| Robotics course (`robots.html#course`) | Ten lessons (`js/robots/course.js`): each has an idea, a formula with a live calculator, a check question and a Listen button. Progress stays in the browser. |
| Robot Design Studio (`robots.html#design`) | Nine missions for mobile robots, arms and drones. Physics in `js/robots/design-calc.js`: torque, grip, tipping, beam sag, stress, thrust and battery time. Motors are generic teaching parts. |
| Space (`space.html`) | Planet explorer, 3D globe with 250 countries and places, ten physics lessons. Planet sounds are data turned into sound (`js/space/sound.js`). No border lines are drawn. Earth, night, cloud and Moon maps come from NASA imagery (via three-globe and three.js examples, MIT); the other planet pictures are original. |
| World Explorer (`drive.html`) | Real streets of any city, built in `js/explore/`. `roads.js` makes a street network from the map tiles, `live.js` calls the public services (OpenFreeMap, Photon, Open-Meteo, Wikipedia, Wikimedia Commons; no keys), `people.js` shows the real people who are online and the private live location link (Supabase; the database is in `db/live_people.sql`, only its `live_*` functions can be called, reports are in the table `live.report`), `main.js` is the page. MapLibre GL JS 6.23.1 (BSD-3-Clause) is in `js/vendor/maplibre/`. |
| Ambulance Run (`ambulance.html`) | 3D game, 20 cities × 3 runs. `js/live/sim.js` is the traffic game (no page code, so it can be tested alone), `cities.js` holds the cities, `js/world/street.js` builds the street of each city and `traffic.js` shows the vehicles. |
| Drive and Listen (`listen.html`) | An endless 3D drive through 25 cities with local stations from the Radio Browser service (`js/live/listen.js`, `radio.js`). |
| Last Zone India (`battle.html`) | Third-person 3D battle game against computer players, 20 levels in 4 places. `js/live/zone-sim.js` is the match, `js/world/arena.js` the places, `js/world/fighter.js` the characters. Characters in `assets/people`: Low Poly Characters by kayquer, CC0. |
| HumindHub community feed (`feed.html`) | Accounts (username and password, no email; bcrypt hash, recovery code), profiles, follows, 24-hour stories, songs, and photo, video and text posts with reactions, comments, reports and team review. `js/feed.js` is the page with `js/feed-account.js`, `js/feed-story.js`, `js/feed-song.js`, `js/feed-safe.js` (no download: own player, files locked with AES-GCM before they are sent, the owner's name printed into every photo and video) and `js/feed-claim.js` (what an owner can do when someone copied a post); the rules for people are in `policy.html#copying`; `assets/tunes` are 12 original tunes made for this site; `assets/hub` are HumindHub's own 100 short videos and their covers, recorded from this site's 3D pages and locked in the same way (made with `tools/hub-videos`, posted with paths that start with `hub/`); `db/community_feed.sql`, then `db/community_accounts.sql`, then `db/community_open.sql` (posts appear at once; the team can switch a check on), then `db/community_safe.sql` (a key for every new post) are the database (closed tables, only `feed_*` functions are public) and `server/feed-files` the edge function that signs and removes files. |
| Country data (`js/data/countries.js`) | Reduced copy of mledoze/countries (world-countries 5.1.0), Open Database License 1.0. |
| Menus (`tools/nav.py`) | One list of areas writes the menu and footer of every page, plus the home sidebar and area tiles. Run it before `tools/security.py`. |
| 12 Contact | apnamacrosass@gmail.com and Instagram @apnamacrosass |

## Learn, create, community and earn pages

All pages share one header (Home, Learn, Explore, Create, Projects, Community, Earn, About, Feedback, plus "More" for the 3D lab, Design Lab, cloud console, 3D models, job portal, tools and policy), a currency picker, a theme switch and a floating Feedback button.

| Page | What it does | Edit the content in |
|---|---|---|
| learn.html | 12 subjects × Beginner, Intermediate, Advanced: key ideas, 3-question quizzes, an auto-checked practice challenge, a project, free courses and research papers. Daily challenge with streak, progress bar and 13 badges earned only from checked activity | js/data/learn.js |
| create.html | Studio tools labelled Works now / On this device / Planned, a 3D solar-panel angle experiment (three.js, loaded on demand), a wind power calculator, project dashboard with milestones and JSON export/import, idea development, weekly innovation challenge, open problems, team example projects, printable portfolio | js/data/studio.js |
| explore.html | One page linking every existing feature | scratchpad generator (static HTML) |
| community.html | Guidelines, share an idea, problem, research, collaboration request or project by email, open problem board, live-vs-planned table | js/data/studio.js (problems) |
| safety.html | 12 dangerous situations step by step in 15 languages, emergency numbers by country, women's safety and rights, 13 lessons, 12 martial arts with a coach, loud alarm, location message | js/data/sos, js/data/emergency.js, js/data/safety.js, js/data/safety.hi.js, js/data/artsMore.js, js/data/safetyMedia.js |
| assistant.html | Answers questions in English, Hinglish and Hindi from the site's own pages, on the device. Can also load a small AI that runs in the browser without internet. See [Offline assistant](#offline-assistant) | js/ai/faq.js (ready answers), js/ai/urgent.js (danger), js/ai/words.js (synonyms) |
| install.html | Installs the site as an app from the browser, steps for Android, iPhone and computer, share link and QR code | js/install.js |
| live.html | Prices of up to 99 coins, gold tokens and share tokens every second, straight from the public data service of an exchange. A formula says how likely a fall or rise of 1 % within the hour is; the page shows how often it was right on 721,500 moments it had never seen. Alarms, 60-second game, opening hours of 9 places with an exchange, official windows for shares | js/livemarket/ (formula: signal.js, numbers.js; learnt with tools/livemarket/) |
| market.html | 240 American shares 2013 to 2018 (MIT data): flow of the whole market, order blocks, fair value gaps, VWAP, 26 strategies tested with costs, practice game, own CSV file, position calculator | js/market/ (data: tools/market_data.mjs) |
| english.html, japanese.html | 100 videos each: the teacher explains the rule, then eight sentences to hear, understand and repeat, the usual mistake, two questions, and the next video by itself. Below: the lesson to read, a quiz, tracing the kana, search; typing practice only for English | Text: tools/lang/*.txt, then `python3 tools/lang/build.py` (writes data/lang/). Sound tracks: tools/film/README.md. Code in js/film/ and js/lang/ |
| suspension.html | One rear suspension as a 3D machine: 16 parts with their job, take apart, measure, cut open, drive over four roads with live curves, five lessons, one worked example | js/suspension/ (link.js holds the geometry, sim.js the physics) |
| skills.html | Wall with 20 skills for work. A skill has 10 lessons (read or listen), quiz, interview practice, learning record; skills without lessons show what is planned | js/skills/, data/skills/ (one file for each skill; `node tools/skills_index.mjs` makes the index and the wall, the build runs it) |
| abroad.html | Working in 12 other countries: finder, demand 2027 to 2040 with sources, ways, papers, interview questions, comparison, own plan, how to check an agent | js/abroad/, data/abroad/ (one file for each country, with the date of the check) |
| journal.html | Night desk: a diary on a 3D typewriter, with archive, stamps, search, questions, backup file and print. Every sheet is encrypted on the device (AES-GCM, passphrase with PBKDF2), nothing is sent | js/journal/ (vault.js locks and saves, desk.js draws the desk, sheet.js is the paper, page.js joins them), css/journal.css |
| circuit.html | Circuit simulator: 37 parts, own solver for voltages and currents, Arduino Uno with own code, oscilloscope, check for typical mistakes, 26 examples, files on the device | js/circuit/ (solver*.js calculates, uno.js joins it with the program, view.js and draw.js draw), js/arduino/ (own small interpreter for Arduino code, no eval) |
| boards.html | Eight boards in 3D (Arduino Uno, Nano, Mega, ESP32, ESP8266, Pico, micro:bit, Raspberry Pi 4): explore every pin, build from parts, wire 48 small projects with a check | `js/boards/`, `js/boards/data/` |
| esp32.html | 20 ESP32 projects: parts, wiring, the sketch, the serial monitor and the finished device. Every sketch really runs in the page in the Arduino interpreter of `js/arduino/` | `js/esp32/` (one file for each project) |
| cybersecurity.html | Security course: lessons as scenes on a 3D table with questions, six games, ten small tools that really calculate (AES, SHA-256, ECDSA, one-time codes), nine true cases with sources, words in Hinglish. Nothing typed leaves the device | js/cyber/ (board.js and pieces.js draw, lesson.js plays, crypt.js calculates), lessons as text in tools/cyber/*.txt, `python3 tools/cyber/build.py` turns them into data/security/ |
| life.html | Today at a glance: a 24-hour clock with the sky, checklist, money of the month, sleep, week and goals; quick notes; settings with country, currency, language, password, copy and Excel file | `js/life/today.js`, `dial.js`, `store.js`, `types.js`, `css/life.css`, `docs/life.md` |
| planner.html | Timetable for a week and a month: proposal from ten kinds of life, a check of what does not fit, pulling with the mouse, calendar file with alarms | `js/life/planner.js`, `build.js`, `ics.js`, `plan.js` |
| budget.html | Month as a strip of days: income, bills, spending, limits, savings goals, table, what a salary buys in other countries (World Bank price levels) | `js/life/budget.js`, `js/life/budget/` (`calc.js` calculates), `data/life/ppp.json` from `tools/life/ppp.mjs` |
| nutrition.html | Food and nutrition: a plate whose rim fills with 16 nutrients, needs by age, body and country (ICMR-NIN, National Academies, EFSA, WHO), 50 meals, 151 foods, what a healthy day costs in 243 countries and territories with 1180 measured prices, advice for every age; no weight goals, no diets for minors | `js/life/nutrition.js`, `js/life/nutrition/`, `data/life/{nutrition,meals,foods,needs,foodcost}.json` from `tools/life/{foods.py,needs.py,foodcost.mjs}` |
| wardrobe.html | Figure dressed for the weather (Open-Meteo, only after a place is chosen), warmth of the clothes in clo, own clothes with photo and wash, outfits, two-week lists with own prices, dress codes, fabrics, care signs | `js/life/wardrobe.js`, `js/life/wardrobe/`, `data/life/wardrobe.json` |
| grooming.html | Hygiene and grooming: 20 drawn guides with a clock, change times for period products and sunscreen, routine by skin and hair type, ingredients and patch test, 16 haircuts, barbers nearby (Photon) and products (Open Beauty Facts), both only after a press; under 18 without shop links | `js/life/grooming.js`, `js/life/grooming/`, `data/life/grooming.json` |
| wellness.html | Sleep and calm: guided breathing, nights and sleep plan, screen time, break timer, exercises to read or hear, mood calendar, help numbers by country | `js/life/wellness.js`, `js/life/wellness/`, `data/life/wellness.json` |
| shop.html | Opens one product search in the shops of a country, compares price per kilo or litre, grocery list, price list. Shows no prices of its own | js/data/shops.js |
| earn.html (work, hours) | 50 kinds of part-time work with a ready message, hourly pay planner, shift clock. No pay figures and no invented openings | js/data/work.js |
| earn.html | Student earning programs with category, region and text filters, estimated payout converted to your currency, source link and check date. Buttons open the official site in a new tab | js/data/offersData.js (put your own referral link in `affiliateUrl`) |
| tools.html#sheet, #doc, #mail | Office tools. **Sheets**: many files, each with up to 20 sheets (tabs), cross-sheet formulas (=Summary!B2), insert/delete rows and columns, formula parser (no eval), opens .xlsx (all sheets)/.csv, saves .xlsx/.csv. **Docs**: many documents; editor that opens .docx/.txt/.html (whitelist-sanitised) and saves .docx/.html/.txt or prints to PDF. **Mail**: templates, drafts and contacts, sends through Outlook on the web, Gmail, the email app, or an .eml draft for Outlook desktop. No mail server: it cannot read an inbox or send by itself | js/tools/sheet.js, doc.js, mail.js, files.js (file list: New, Save, Duplicate, Delete), zip.js |
| Categories (`js/views.js`, `css/views.css`) | Long pages (index, tools, robots, create) show one topic at a time. A section takes part when it has `data-view` (category) and `data-t` (short name). Old `#links` open the right topic. Without JavaScript every section stays visible. |
| sheets.html, docs.html, mail.html, files.html, code.html, templates.html | Each tool on its own page (`js/tools/office-page.js` loads only the code a page needs); the same tools are also on tools.html. **Sheets**: formula engine with 114 functions (`formula.js`, no eval), charts (`chart.js`), .xlsx/.csv (`xlsx.js`). **Docs**: `doc.js`, .docx in and out (`docx.js`, which also holds the HTML whitelist for pasted and opened content). **Mail**: `mail.js`, plus calendar and tasks with .ics (`calendar.js`). **My drive**: IndexedDB, paste to add (`drive.js`). **Code**: `play.js` runs each language in a worker or sandboxed frame; `js/vendor/run/` holds sucrase, fengari, JSCPP, sql.js, marked and qrcode-generator (see LICENSES.txt); Python (Pyodide) comes from jsDelivr. **Templates**: 1,038 templates made by `templates.js` from the lists in `js/data/tpl-*.js`; open one with `sheets.html#t=ID`. |
| about.html | Mission, what works today, data, contact | – |
| feedback.html | Feedback, idea, technical issue, feature request or support. Builds an email to apnamacrosass@gmail.com in your own email app, a Gmail web link, or copies the text. Nothing is sent by the site | – |

Navigation uses the same seven groups everywhere (home sidebar, the More menu, Explore): Learn, 3D labs, Create, Office and free tools, GPU cloud, Careers and earning, Community and help. The currency picker appears only where prices are shown: Buy tokens (pay in INR, other currencies are estimates) and Earn.

Shared scripts: `js/currency.js` (18 currencies, daily rates from open.er-api.com with Frankfurter as backup, 12-hour cache, labelled fallback rates), `js/progress.js` (learning progress, projects and badges in localStorage), `js/site.js` (mobile menu, feedback button, card tilt, reveal on scroll).

**Needs a backend before it can exist (not built):** sync of projects and progress across devices, real-time collaboration, a server-side email form, and live job openings. (HumindHub has its own backend with accounts, see below.)

## Files

```
index.html            Page: sections, older explainers, page styles
css/lab.css           Lab styles (dark graphite with green accents, responsive, focus states, reduced motion)
js/lab/data.js        Structured data: zones, 47 components, camera presets, parts, links, scenarios, guide articles, tour
js/lab/scene.js       Renderer, camera, orbit controls, environment lighting, picking, labels, camera flights
js/lab/campus.js      The 3D campus and its animated energy, network and coolant flows
js/lab/assembly.js    Server assembly bench and the wiring layout
js/lab/sim.js         Simulation model (runs in the browser)
js/lab/voice.js       Speech narration with subtitles (on top of js/say.js); dictation hook
js/lab/assistant.js   Offline guide search, and Claude answers through the platform or your backend
js/lab/main.js        Connects the UI to everything above (lazy-loads the 3D modules)
js/lab/solar.js       Home page 3D solar system
js/lab/compute3d.js   Home page 3D energy chain: Sun to algorithm, cloud, LLM and quantum computer
js/lab/catalog.js     The 54 GPUs and CPUs of the cloud console, sizes, regions, example token rates
js/lab/cloud3d.js     3D model and 30-second design video for each chip
js/lab/wallet.js      Buy tokens panel: account, balance, token packs, Razorpay Checkout
assistant.html        The assistant page; js/ai/ holds its code, js/vendor/ai/ the engine (README.txt there: sources, licences, checksums)
sw.js, offline.html   Service worker: pages open again without internet
server/app.mjs        The server: site, accounts, token payments, optional AI answers
server/db.mjs         SQLite tables and the token ledger (credits each payment once)
server/auth.mjs       Password hashing (scrypt) and login sessions
server/razorpay.mjs   Razorpay orders and signature checks (REST API, no SDK)
server/ask.mjs        Optional Claude answers for the assistant
server/packs.json     Token packs and prices (EXAMPLE values: set your own)
server/test-payments.mjs  npm test: 25 checks against a fake Razorpay
.env.example          Settings to copy into .env
package.json          Only for the server
```

## Build and check

```bash
python3 tools/build.py
```

Run it after every change. It brings all pages up to date in the only order that works, stops at the first error, and ends with a check of the whole website: every link, import and picture, no page without a link to it, one heading per page, a text for every picture, the owner on every page, and an address in `sitemap.xml` that really exists.

| Step | What it does |
|---|---|
| `js/home/desk.js`, `assets/home/desk-*.webp` | The typewriter desk at the top of the home page. First a still picture of it (one per background, one shape for phones, 30 to 80 KB), then the journal page itself in a frame, once the page is ready. With data saving or a very slow connection it stays a picture that opens the journal. The desk has no wall: it stands on the colour of the page. |
| `js/home/labs.js` | The row "New labs" on the home page |
| `css/pages.css`, `css/lab.css`, `js/theme.js` | Three backgrounds on every page, also in the video app: black, white, blue. Black and blue have light writing, only white is a light page. |
| `tools/pictures.py` | Makes the sizes of our own pictures from the originals in `tools/pictures`: AVIF for the pages, JPEG for link previews. Texts for them are in `tools/pictures.json`. Writes the owner, and others whose work is in a picture, into each file (EXIF and XMP), so that the name goes along when somebody saves it. Also the small planet maps for the first view of `space.html` (`assets/space/small`); a full map comes when the visitor zooms in or flies to the planet. Needs Pillow 11.3 or newer |
| `engineering/tools/build.mjs` | The pages of the engineering library (see `engineering/README.md`) |
| `tools/first_view.mjs` | The first robot, the first city and the number of companies, written into their pages so that nothing moves when the scripts run |
| `tools/assistant_index.mjs` | What the assistant and the search can find |
| `tools/nav.py` | Menu, footer, copyright line, home tiles, topic menus and the version number of styles and scripts |
| `tools/seo.py` | Author, copyright, canonical address, link preview and structured data (JSON-LD) on every page, `sitemap.xml` and `robots.txt` |
| `tools/security.py` | The security rules in the head of every page |
| `tools/offline_files.mjs` | The list of files that "Save the website on this device" keeps |
| `tools/check.py` | The check. `python3 tools/check.py -v` also names own files that nothing uses |

**Fonts** are our own files in `assets/fonts`, listed in `css/fonts.css`; no page asks another company for a font. The typewriter letters of `journal.html` are Special Elite (Apache License 2.0, text beside the file). `python3 tools/fonts.py` (needs fonttools and brotli) splits the rare letters of Inter into three files, so that one ₹ costs 9 KB and not 83. It is only needed when the font itself changes.

**Owner, year and address** of the website are in `tools/site.json` and nowhere else. Change them there and run the command; for the videos section also run `bash tools/videos.sh`.

**Search engines:** this website lives in a folder of `apnamacrosass.github.io`. Search engines read `robots.txt` only at the top of a host, so it starts to count when the website has its own domain. Until then, send `sitemap.xml` once by hand in Google Search Console.

## Offline assistant

No server, no API key, no cost per question. Two parts:

1. **Quick answers** (`js/ai/find.js`): plain JavaScript that searches the site's own pages (`site-index.json`) and ready answers (`faq.js`), does sums, and shows first steps and emergency numbers in danger. Works on every phone, at once.
2. **Offline AI** (`js/ai/worker.js`): Qwen2.5 0.5B through WebLLM on WebGPU, in a worker. Nothing is downloaded until the visitor presses "Load Offline AI (~300 MB)". The device is checked first (WebGPU, graphics limits, memory, free space). Weights come once from Hugging Face, in parts that survive a lost connection, and stay in the browser's Cache storage. It answers questions that the pages do not answer, and explains facts from our pages; every such sentence is checked against the page (`guard.js`). It stays quiet on health, law, money, news and danger, and on questions with a ready answer.

Know its limits: a model this small is often wrong, and it writes only English. WebGPU is needed; on other devices the quick answers still work.

After changing texts, pages or files, run the one command under "Build and check".

**Service worker** (`sw.js`): the newest version always wins when the network answers; a saved page is used only without a connection, after 5 seconds of silence, or on a server error. Files whose address names their version (`?v=…`), and our own pictures and fonts, come from the saved copy at once. To switch it off for all visitors, publish `sw.js` with only the two lines shown at its top.

## Run locally

ES modules do not load from `file://`, so serve the folder over HTTP:

```bash
cd mfg3d
```

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. Any static server works, for example `npx serve`.

## Deploy

Upload this folder to any static host, such as GitHub Pages, Netlify, Vercel or Cloudflare Pages, but leave out `server/`, `.env` and `node_modules/`. All links are relative, so it also works in a subfolder like `username.github.io/repo-name/`. The site must be open over https (localhost counts too), otherwise browsers switch off the offline copy and the offline AI. A static host cannot take payments; for that, run the server below.

three.js r128 is part of the site (`js/vendor/three/`), so no CDN is needed.

## The server: buying tokens and live AI answers

Without the server the site still works fully, and the **Buy tokens** panel shows example packs with an email or Instagram link. Nothing pretends to charge anyone. With the server, people can create an account, pay through Razorpay (UPI, cards, net banking) and see their token balance.

### How a payment works

1. The person logs in and clicks **Buy** on a pack. The server looks up the price in `server/packs.json` (the browser never sends the amount) and creates a Razorpay order.
2. Razorpay Checkout opens. The card or UPI details go to Razorpay only; this site never sees them.
3. When the payment succeeds, the server checks Razorpay's signature, asks Razorpay whether the order is paid, and only then adds the tokens.
4. The Razorpay webhook (`order.paid`, `payment.captured`) and a check every 10 minutes catch payments where the person closed the tab early.
5. Every token change is a row in an append-only ledger, and each order can be credited only once, however many times Razorpay or the browser reports it. A wrong amount is never credited.

### Set it up

Needs Node 22.13 or later.

```bash
npm install
```

```bash
cp .env.example .env
```

Fill in `.env`:

- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` from Razorpay dashboard > Account & Settings > API keys. Start with **test mode** keys (`rzp_test_...`); switch to live keys after Razorpay activates your account (business PAN, bank account and KYC).
- `RAZORPAY_WEBHOOK_SECRET`: in Razorpay dashboard > Webhooks, add `https://YOUR-DOMAIN/api/razorpay/webhook` with the events `order.paid` and `payment.captured`, and choose a secret.
- `PUBLIC_ORIGIN`: your site address exactly as the browser shows it, for example `https://apnamacrosass.com`. With `https://` the login cookie is marked Secure.
- `TRUST_PROXY=1` only if a reverse proxy (Nginx, a hosting panel, Cloudflare) sits in front of Node.

Set your real prices in `server/packs.json` (amounts are in paise and include GST) and keep the example list at the top of `js/lab/wallet.js` in step with it.

Turn the panel on by adding this line to `index.html` before the `js/lab/main.js` script:

```html
<script>window.APNAMA_CONFIG = { api: true, aiEndpoint: '/api/ask' };</script>
```

Leave out `aiEndpoint` if you do not use the AI assistant. Then start it:

```bash
npm start
```

The site is at http://localhost:8787. Check everything without real keys:

```bash
npm test
```

In Razorpay test mode, pay with the test cards or test UPI IDs from Razorpay's documentation, then confirm the tokens appear.

### Live AI answers (optional)

Set `ANTHROPIC_API_KEY` in `.env` and the server answers `POST /api/ask` with `{ "question": "...", "lang": "en" | "hi" }`. On your own computer you can sign in instead of using a key:

```bash
ant auth login
```

Then start with `APNAMA_ASSISTANT=1` set. The default model is `claude-opus-5-5` (`APNAMA_MODEL` changes it), effort is low because answers are short, server-side refusal fallbacks are on, and each IP address can ask 20 questions per 10 minutes.

### Security notes

- Secrets live only in `.env` or your host's secret settings, never in `index.html` or `js/`. `.env`, `server/` and the database are never served.
- Passwords are hashed with scrypt; sessions are random tokens stored only as hashes, in an HttpOnly, SameSite=Lax cookie.
- Requests that change anything must come from your own site (Origin check) and be JSON. Logins, sign-ups, orders and AI questions are rate-limited.
- Back up `server/data/apnama.db`: it holds accounts and balances.
- Tokens are prepaid credit for your own servers only. Before going live, publish terms, a refund policy and a privacy policy (Razorpay asks for these), and check GST invoicing with your accountant.
- Not built yet: spending tokens when a server runs, password reset by email, and an admin page. Until then, the team starts servers and deducts tokens by hand.

### Deploy

Run it on any host with Node 22.13 or later and a disk that persists (a VPS, Hostinger VPS, Render with a disk, Railway, Fly.io with a volume). Serverless hosts without a disk do not suit SQLite. Put HTTPS in front (Nginx, Caddy or your host's panel), set `PUBLIC_ORIGIN` to the https address and `TRUST_PROXY=1`.

## Contact form: making it actually send

The purpose form never claims to send anything. It prepares the message and offers email (mailto), Instagram DM and copy. To deliver submissions automatically, connect one of these and then change the confirmation text:

- **A form service** (Formspree, Basin, Getform): POST the fields to their endpoint and show success only after a 2xx response.
- **Your own endpoint**: add `POST /api/contact` to the proxy. Validate the fields, rate-limit, and send through an email API (Resend, Postmark, SES) with the key in an environment variable. Store messages in a database if you need a record.

## Honest limits

- The 3D models are built from code (boxes, cylinders, tubes), not imported CAD or GLB files. They are accurate in layout and function, not photoreal.
- All figures are typical teaching values for a generic campus, and all live numbers are simulated.
- Voices: `js/say.js` speaks with the first of three voices that can do it: our own recordings (audio/say), the voice of the device, and for English a small voice that comes with the site (js/voice). After a change of texts that are read aloud, record them again: tools/say/README.md. The recorded and the small voice are made by a computer.
- Voice input works through the claude.ai dictation capability (Chromium browsers and the desktop app). The site does not open the microphone directly.
- Progress (assembly, connections, quiz) is stored in this browser's localStorage only.
- Token prices and hardware rates are examples until you set your own. Payments run only on your own server with your Razorpay account; the claude.ai copy cannot take payments.

## Security

- Every page carries a Content Security Policy and a referrer policy in a `<meta>` tag, because GitHub Pages cannot send security headers. Only this site's own scripts run; each page may connect only to the services it needs. **After editing any page, run `python3 tools/security.py`**: it rewrites the policy and the hashes of the page's inline scripts (an inline script you change is otherwise blocked).
- three.js is served from `js/vendor/three/` (MIT licence), not from a CDN.
- Only the Tools and Code pages allow eval, WebAssembly and inline scripts, because the code playground runs the visitor's code (in workers and a sandboxed frame).
- No secret keys in the site. Server keys belong in environment variables (see `.env.example`); the server sends nosniff, frame, HSTS and permissions headers.
- Report problems to apnamacrosass@gmail.com (`.well-known/security.txt`).
- For the GitHub account itself: turn on two-factor authentication and protect the `main` branch.

## Videos section

`videos/` is built from the Next.js source in `tools/videos-app` with `bash tools/videos.sh`. Do not edit `videos/` by hand. The raw data files (`videos.jsonl`, `mentions.jsonl`, `related.jsonl`, `taxonomy.json`) go in the `data/` folder of that source and are not in this repository. On your own domain, build again with `VIDEOS_BASE=/videos`. Data sourced from HackerTube (ODC-By 1.0).
