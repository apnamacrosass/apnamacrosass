# ApNamaCroSasS (AMS) · 3D Green Energy Data Center

Interactive 3D learning site: solar system, the energy chain from the Sun to every computer, a 3D data center campus, GPU server assembly, simulation, GPU and CPU cloud console, and more.

Live on GitHub Pages: Settings > Pages > Deploy from a branch > `main` / root.

Contact: supporthumindhub@gmail.com · Instagram @apnamacrosass

## Run it locally

ES modules do not load from `file://`, so serve the folder:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Notes

- Online token payment and live AI answers need a separate Node server; on GitHub Pages the Buy tokens panel offers email and Instagram instead, and the assistant answers from its built-in guide.
- The 3D engine (three.js r128) loads from public CDNs.

## 3D Design Lab (`#designlab`)
Five experiments: LED and resistor, solar string, battery pack, cable and breaker, GPU server cooling.
Each one goes Learn → quick check (Design unlocks after a correct answer) → Design (you choose every value) → Test.
`js/lab/designlab-data.js` holds the formulas and checks (pure, testable in Node); `js/lab/designlab3d.js` builds the
3D lab room and rebuilds the apparatus from your design; `js/lab/designlab.js` is the UI. Progress is kept in localStorage only.

## Careers, tools, themes and policy

- `models.html`: 3D design library of 1000 original models (CPUs, GPUs, server racks, electric cars, rockets, satellites, solar systems, wind turbines, batteries and EV charging, green data centers). `js/models/gen.js` builds each one from its number with a seeded generator, so nothing is copied from other sites. Turn them in 3D, change the main colour and download GLB, STL, OBJ or PNG.
- `jobs.html`: careers directory of 600+ real tech companies worldwide (AI, software, chips, electronics, automation, design and more). It links only to each company's official site, a LinkedIn jobs search and, for companies in India, a Naukri search. It never lists invented job openings. Filters, saved companies and "Today's 12".
- `tools.html`: free tools that run in the browser.
  - Developer tools: JSON, Base64, URL, JWT decoder, hashes, UUID, passwords, regex, timestamps, colours, word count.
  - Code playground: JavaScript, Python (Pyodide, downloaded on first run) and HTML, plus a lesson on calling Claude from your own server.
  - Also: a design canvas, a SIP calculator, a video trimmer/exporter, live tech news (Hacker News and DEV) and a private drive (IndexedDB, this device only).
- Downloads go through `js/dl.js`, which keeps the file link alive long enough for phones and shows a tap-to-save link if the browser blocks the automatic download.
- Background themes: dark, white and light grey, set by `js/theme.js` and saved in the browser.
- `policy.html`: privacy policy, terms of use and disclaimers.
