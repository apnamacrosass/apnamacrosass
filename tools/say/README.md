# Recorded voices

Every fixed sentence that a page reads aloud has a recording, so the voice works on phones and in apps that have no speech engine.

1. `js/spoken.js` puts the spoken texts together. The pages and the collector use the same functions; change a text there, not in the page.
2. `node tools/say/collect.mjs LIST.json` collects all sentences and tells how many there are.
3. `python tools/say/make.py LIST.json [part …]` records the parts whose sentences have changed: `audio/say/<part>-<n>.mp3` and the list `data/say/<part>.json`.
   `--show` prints how units, signs and program code are read.

The part `hello` is different: the introduction of every page and language in two files, from `js/hear/intro.js`. `audio/say/hello/<page>-<en|hi>.mp3` holds the first
words (2 to 7 seconds), `…-2.mp3` the rest, and `data/say/hello/<page>.json` says which sentence stands where. The speaker button (`js/hear.js`) starts the first file inside
the press, before the player is loaded, so a slow connection is no reason for silence. Chrome begins to play only when 32 KB or the whole file are there: that is why the first
file is small. All this works only when `js/hear.js` stands in front of the button, without `defer`: `tools/nav.py` writes it there and `tools/check.py` watches over it.
`…/about.html#sound-test` opens the sound test: number one is a sound file, number two the sound mixer of the browser, number three the voice of the device.

The voices come from the open model Kokoro (Apache 2.0) and run on an ordinary computer without a graphics card: about eight times faster than speaking.
What to install stands in `tools/film/speech.py`.

`js/say.js` plays a recording when there is one. Otherwise it asks the voice of the device, and for English the small voice in `js/voice/`
(SVOX Pico, Apache 2.0, compiled by the Echogarden project). Pages that use the small voice need `'wasm-unsafe-eval'` in `tools/security.py`.
