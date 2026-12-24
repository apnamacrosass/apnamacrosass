# Engineering pages

Three pages of the website are built from the library in `engineering/data`:

| Page | What it shows |
|---|---|
| `semiconductors.html` | How chips are made: materials, machines, factories, laboratories and chips |
| `humanoids.html` | Humanoid robots, their parts, programs and laboratories |
| `engineering-videos.html` | The videos of the library, each from its original channel |

## After every change

```
python3 tools/build.py                                  # writes the pages (engineering/tools/build.mjs), then menu, footer, owner data and security rules, and checks all links
export NODE_PATH=$(npm root -g)                         # so that the tests find Playwright
node engineering/tests/run.mjs                          # tests everything
```

`tools/build.py` keeps the right order. It can run any number of times: a second run changes nothing.
`node engineering/tools/build.mjs --check` writes nothing. It only says whether the pages are up to date (exit code 0 or 1).

## Files

| File | What it is |
|---|---|
| `data/semiconductors.json`, `data/humanoids.json` | The projects. Text only: HTML in it is shown letter by letter |
| `data/videos.json` | The videos and their groups |
| `tools/build.mjs` | Writes the pages. The titles and introductions of the pages are at its top |
| `js/view.js` | The templates of photos, videos and the details view. The tool and the browser use the same ones |
| `js/engineering.js` | Search, filters, details view, video player, addresses |
| `js/first.js` | Three lines that run before the page is painted, so that nothing moves when an address contains a filter |
| `css/engineering.css` | The styles. Every class starts with `en-`; the colours come from `css/pages.css` |
| `semiconductors/ID.html`, `humanoids/ID.html` | Written by the tool: one plain page for each project |
| `semiconductors/ID.json`, `humanoids/ID.json` | Written by the tool: the same project as data, for the details view |
| `search/*.json` | Written by the tool: the words of the long texts that are not on the cards, for the search |
| `tests/` | The tests |

Do not change by hand what the tool writes, and in the three pages nothing inside `<main>`: the tool writes it again.

## Add or change a project

1. Add it to `data/semiconductors.json` or `data/humanoids.json`. The order in the file is the order on the page. An `id` holds letters, digits and `-` only, and no other project may have it.
2. Every project needs at least one photo or one video. A photo needs its author, licence and page on Wikimedia Commons.
3. A new video goes into `data/videos.json`. Write its id into `videos` of the project, and the id of the project into `entries` of the video.
4. Run the commands above. The tests name everything that is missing.

If a project is removed, the tool also removes its plain page and its data.

## How it works

- All cards are in the HTML. The page can be read, and search engines can find it, before any script runs or without one.
- Opening a project loads one small file, and then the files of its two neighbours. The words for the search are loaded when somebody goes to the search field. The browser never loads `data/*.json`.
- The cards further down are drawn right after the first paint, so that a slow phone shows the page earlier.
- Without JavaScript a card opens the plain page of its project, and a video opens on YouTube.
- Photos are the 500 px files of Wikimedia. The details view takes the 960 px file, if there is one, only on a wide screen with a high resolution.
- Nothing is loaded from the video player before somebody presses play. Escape closes the details view while a video plays. After a click into the player itself, the keys belong to the player, and Escape works again after a click beside it.
- Text from the library becomes HTML in one place only (`html()` in `tools/build.mjs`), and there everything is escaped. In the browser it is only ever set as text.
- Every file has its own version (`?v=`), made from its content. The version of the website is not touched.

## Addresses

| Address | What it opens |
|---|---|
| `semiconductors.html#e=ID` | One project |
| `semiconductors.html#t=TOPIC&q=WORDS&c=COUNTRY&k=KIND` | A filtered list; each part can be left out |
| `engineering-videos.html#g=GROUP&q=WORDS&k=KIND` | Filtered videos |
| `engineering-videos.html#v=ID` | One video. It plays only after a click |

## Tests

`node engineering/tests/run.mjs` checks the library, the tool and the pages in Chromium: at five widths, in the three backgrounds, with the keyboard, without JavaScript, with missing pictures, a slow or lost connection, and with text that tries to be code.
Add a part of a name to run only some of them, for example `node engineering/tests/run.mjs search`.
What they expect is worked out from the data files, so they also fit new data. They load no real picture or video.
