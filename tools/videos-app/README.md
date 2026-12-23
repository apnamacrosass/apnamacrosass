# ApNamaCroSasS videos

The `/videos/` section of the ApNamaCroSasS website. `tools/videos.sh` in the website folder builds it and puts it in place.

6,454 videos that Hacker News keeps recommending, sorted into 150 topics (16 areas) and 14 formats. Every topic, filter and search is a playlist that plays by itself. Six languages, with right-to-left layout for Arabic.

Next.js App Router, TypeScript, Tailwind CSS. The result is a static site: no server, no database, no API keys.

## Run

Needs Node.js 20.9 or newer.

    npm install
    npm run dev        # http://localhost:3000
    npm run build      # writes the finished site to ./out
    npm run preview    # serves ./out

It is hosted in a sub-folder, so set `NEXT_PUBLIC_BASE_PATH` before `npm run build`. Now it is `/apnamacrosass/videos`. When the website moves to its own domain, change it to `/videos` and build again, or the section will not load.

`vercel.json` holds the security headers for Vercel. On another host, set the same headers there.

## Where things are

| Path | What it does |
| --- | --- |
| `data/` | The raw HackerTube files. Read `DATA.md` first. |
| `scripts/build-data.mjs` | Turns them into small files. Stops the build if an id, category or translation is missing. |
| `src/i18n/names.txt` | Area, topic and format names: `id\|hi\|ja\|ar\|fr\|es` |
| `src/i18n/ui.ts` | All buttons and labels in 6 languages |
| `src/components/Watch.tsx` | Playlist player: queue, shuffle, auto-advance, skipping broken videos |
| `src/lib/list.ts` | How a playlist is described in the URL, filtered and shuffled |
| `src/lib/playlists.ts` | Custom playlists in `localStorage` |

## Good to know

- Captions appear in the chosen language only when YouTube has them for that video.
- "Listen" reads the summary with the voice of the device, in the chosen language.
- Dubbed voices and ads belong to YouTube. The player rules do not allow blocking ads.
- Summaries, reasons and quotes in 5 languages are in `data/i18n/LANG.jsonl`. They were made once with the open Firefox Translations models (MPL 2.0), and people have not checked them. HN comments stay in English.
- Custom playlists stay in one browser. Clearing its data deletes them.
- Summaries, topics and formats were written by AI (see `DATA.md`). Comments belong to their Hacker News authors.

## Credit

Data sourced from [HackerTube](https://hackertube.org) (ODC-By 1.0), built from [open-index/hacker-news](https://huggingface.co/datasets/open-index/hacker-news). Keep this credit in the footer.
