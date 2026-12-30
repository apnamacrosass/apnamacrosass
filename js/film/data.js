// The films of a language: times of every spoken piece, the 3D pictures, and where a single sentence stands in a sound track.
// Made by tools/film (make.py, pictures.py). What the letters mean: tools/film/README.md
import { lang, place, first } from '../lang/data.js';
let all = null;
export async function startFilms() { const r = await fetch(`data/film/${lang}.json`); if (!r.ok) throw new Error(`films: ${r.status}`); all = await r.json(); }
export const film = n => all.films[n - 1];
export const cover = n => all.covers[n - 1];
export const cast = (n, woman) => { const side = all.cast[woman ? 0 : 1]; return side[(n - 1) % side.length]; };
export const src = n => `audio/${lang}/${String(n).padStart(3, '0')}.mp3?v=${film(n).v}`;
export const picture = name => `assets/film/${name}.webp`;
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Pieces for the listen buttons: { src, from, to }
const piece = (n, from, to) => ({ src: src(n), from, to });
export const rowPiece = (n, i, slow) => { const s = film(n).s[i]; return slow ? piece(n, s[4], s[5]) : piece(n, s[0], s[1]); };
export const rightPiece = n => piece(n, film(n).m[3], film(n).m[4]);
export function letterPiece(n, lesson, letter) { for (let r = 0; r < lesson.k.length; r++) { const c = lesson.k[r].findIndex(k => k[0] === letter); if (c >= 0) return piece(n, ...film(n).k[r][c]); } return null; }
// Single English words are kept in one sound file for each unit
export function wordPiece(n, word) { const { u } = place(n), w = all.words?.[u], t = w?.[1][word.toLowerCase().replace(/[^a-z0-9']/g, '')]; return t ? { src: `audio/en/words-${u + 1}.mp3?v=${w[0]}`, from: t[0], to: t[1] } : null; }
export const unitOf = n => place(n).u;
export { first };
