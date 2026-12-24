# Engineering pages

Three pages of the website read a small database of real projects, photos and videos:

| Page | Shows |
| --- | --- |
| `semiconductors.html` | chips: machines, factories, materials, methods |
| `humanoids.html` | humanoid robots and their parts |
| `engineering-videos.html` | all videos, in groups |

They use the header, footer, colours and buttons of the website (`css/pages.css`). Everything else is in this folder. No libraries, no build server.

## After every change of data, scripts or styles

```
node engineering/tools/build.mjs            # writes the generated files, the version numbers and the parts of the pages that come from the data
node engineering/tools/build.mjs --check    # changes nothing, exit code 1 if something is old
export NODE_PATH=$(npm root -g)
node engineering/tests/run.mjs              # all tests, about one minute, exit code 0 or 1. Needs Playwright with Chromium
node engineering/tests/run.mjs videos       # only the tests with this word in their name
```

The tool can run as often as you like: the second time it writes nothing. It needs Node 22.7 or newer (tested with 22.23). If the head, menu or footer of the pages changed, run `python3 tools/nav.py && python3 tools/security.py` as for every other page. The two do not disturb each other.

## Folders

- `data/` is the database, written by hand: `semiconductors.json`, `humanoids.json`, `videos.json`. **Change only these files.**
- `generated/` is made by the tool. Never change it by hand.
- `js/` is the code of the pages, `engineering.css` the styles (all class names start with `en-`).
- `tools/` makes the generated files, `tests/` checks everything.

## How a page stays fast

A phone first gets only what the list shows, then the words for the search. Everything about one project comes when somebody opens it.

| File in `generated/` | Loaded |
| --- | --- |
| `semiconductors.json` | with the page: name, maker, country, one line and first photo of every project |
| `semiconductors-words.json` | after the list: more words for the search |
| `semiconductors.ID.json` | when the project is opened (its neighbours in advance) |
| `videos.json` | with the video page |

The browser loads photos only when they come near, and the YouTube player only after a click.

## A new project

Add an entry to `data/semiconductors.json` or `data/humanoids.json`. The order in the file is the order on the page. The tests say what is missing.

- `id`: letters, numbers and `-`. It is part of the address (`semiconductors.html#e=ID`), so do not change it later.
- `facts`: `[name, value, number of the reference]`. The first reference is 1, and 0 means no reference.
- `photos`: only from Wikimedia Commons (the tool leaves out all others), with author (`by`), licence (`lic`, `licUrl`) and photo page (`page`).
- `videos`: YouTube ids that are also in `data/videos.json`. There, `entries` names the project again.

Addresses can be shared: `#e=` project, `#v=` video, `#t=` topic, `#g=` group, `#c=` country, `#k=` kind, `#q=` search, for example `semiconductors.html#t=litho&q=euv`.
