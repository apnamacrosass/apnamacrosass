# HumindHub's own short videos

The 100 videos in `assets/hub/` are recorded from this website's own 3D pages, with music made by `music.py`. No picture, video or sound of anybody else is used. The words and facts are in `topics.py` and come from the data of the site.

You need Python 3 with numpy and OpenCV, Node with Playwright, ffmpeg, and the fonts:

    npm install --no-save @fontsource/poppins @fontsource/baloo-2 @fontsource/space-grotesk @fontsource/anton
    mkdir -p music && python3 music.py 0 12
    python3 topics.py                       # writes topics.json
    python3 -m http.server 8125 -d ../..    # the site, in a second terminal
    node rec.js test 0 1 smartphone         # eight pictures and the cover in t/, to look at first
    node rec.js full 0 4                    # part 0 of 4: the videos and covers in out/
    python3 check.py                        # length, loudness, empty or frozen pictures
    python3 posts.py                        # mixed order: order.json, add.sql and off.sql (hides them all)
    python3 mark.py                         # the moving name inside every video, in marked/
    node seal.js                            # locks videos and covers (plain/), in sealed/, with the keys in sealed.json

Only the locked files of `sealed/` go to `assets/hub/`; never publish the plain videos, because everything in this repository can be downloaded. After the site is published, the posts get the paths `hub/NAME.bin` and the key of `sealed.json` in the database. `js/feed.js` plays paths that start with `hub/` from the site; everything people upload stays in the private storage.
