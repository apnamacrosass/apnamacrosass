# Recorded voices

Every fixed sentence that a page reads aloud has a recording, so the voice works on phones and in apps that have no speech engine.

1. `js/spoken.js` puts the spoken texts together. The pages and the collector use the same functions; change a text there, not in the page.
2. `node tools/say/collect.mjs LIST.json` collects all sentences and tells how many there are.
3. `python tools/say/make.py LIST.json [part …]` records the parts whose sentences have changed: `audio/say/<part>-<n>.mp3` and the list `data/say/<part>.json`.
   `--show` prints how units, signs and program code are read.

The voices come from the open model Kokoro (Apache 2.0) and run on an ordinary computer without a graphics card: about eight times faster than speaking.
What to install stands in `tools/film/speech.py`.

`js/say.js` plays a recording when there is one. Otherwise it asks the voice of the device, and for English the small voice in `js/voice/`
(SVOX Pico, Apache 2.0, compiled by the Echogarden project). Pages that use the small voice need `'wasm-unsafe-eval'` in `tools/security.py`.
