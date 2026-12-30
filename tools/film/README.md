# Lesson films

The 100 English and 100 Japanese lessons are films: a sound track, a table with times, and scenes that the page draws itself (`js/film/`).
The text is never inside a picture, so it stays sharp, can be read by a screen reader and is small to load.

1. The text comes from `data/lang/` (made by `tools/lang/build.py`).
2. `python tools/film/make.py en 1 100` and `… ja 1 100` make the sound tracks `audio/<language>/NNN.mp3` and a table of times for each.
   `python tools/film/make.py words` records single words for the word cards.
3. `python tools/film/pictures.py FLUENT LIST` picks a 3D picture for every sentence with the rules in `pictures.txt` and writes `assets/film/`.
4. `python tools/film/make.py join` writes `data/film/en.json` and `ja.json`. It must say 100 films for each language.

One film in the table: `t` title, `w` welcome, `r` rule with the start of every piece, `k` letters, `g` the call to join in,
`s` eight sentences [normal, meaning, slowly, end of "your turn", voice], `m` the usual mistake, `q` two questions, `z` the end, `d` length in seconds,
`v` the first letters of the file's fingerprint, `p` the pictures.

Voices: Kokoro-82M (Apache 2.0). Pictures: Fluent Emoji by Microsoft (MIT, licence in `assets/film/LICENSE.txt`).
Setting up the voices: `tools/film/speech.py`.
