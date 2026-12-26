# How the numbers of the live market page were learnt

The page `live.html` says for every name how likely it is that the price falls or rises 1 % within the next hour.
The formula is a logistic regression with 28 inputs. `js/livemarket/signal.js` turns prices into the inputs, `js/livemarket/numbers.js`
holds the weights. The same `signal.js` is used on the page and for learning, so both always mean the same thing.

The past prices come from the public archive of Binance (https://data.binance.vision, CC BY-NC-SA 4.0). They are not part of this
repository: about 1.5 GB arrive in a folder `raw`. The licence allows no commercial use without permission.

| Step | Command (in this folder) | What it does |
|---|---|---|
| 1 | `mkdir raw && python3 fetch.py 0 1` | Loads one-minute prices of 1 December 2025 to 24 December 2026 for the names in `chosen.json` |
| 2 | `python3 conv.py` | Turns them into plain arrays |
| 3 | `node feat.mjs coin market`, then `node feat.mjs coin 0 3`, `coin 1 3`, `coin 2 3`, `token 0 2`, `token 1 2`, `extra 0 2`, `extra 1 2` | Writes the inputs and what really came next, every quarter of an hour |
| 4 | `python3 final.py coin`, then `final.py token` and `final.py extra` | Learns from everything before 1 November 2026 and tests on the days after it. The tokens and the extra coins are never used for learning |
| 5 | `python3 past.py coin 3` | Counts what came after sharp falls, jumps, highs and lows |
| 6 | `python3 write_numbers.py` | Writes `js/livemarket/numbers.js` |

Result on 721,500 later moments that the formula had never seen (141 names, 78 of them new to it): where it said about 25 %, the price really fell 1 % or more in 24.9 %
of the cases, where it said about 75 % in 71.8 %. AUC 0.773. It is good at how strongly a price will move and nearly blind for the
direction: 51.9 of 100 were right.
