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

- `jobs.html`: careers directory of 600+ real tech companies worldwide (AI, software, chips, electronics, automation, design and more). It links only to each company's official site, a LinkedIn jobs search and, for companies in India, a Naukri search. It never lists invented job openings. Filters, saved companies and "Today's 12".
- `tools.html`: free tools that run in the browser.
  - Developer tools: JSON, Base64, URL, JWT decoder, hashes, UUID, passwords, regex, timestamps, colours, word count.
  - Code playground: JavaScript, Python (Pyodide, downloaded on first run) and HTML, plus a lesson on calling Claude from your own server.
  - Also: a design canvas, a SIP calculator, a video trimmer/exporter, live tech news (Hacker News and DEV), a private drive (IndexedDB, this device only) and the top 10 3D-model websites.
- Background themes: dark, white and light grey, set by `js/theme.js` and saved in the browser.
- `policy.html`: privacy policy, terms of use and disclaimers.
