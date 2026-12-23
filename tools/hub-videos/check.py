# every finished video: length, size, picture, sound. usage: check.py [part parts]
import json, subprocess, sys, re, pathlib, cv2, numpy as np
D = pathlib.Path(__file__).parent; T = json.load(open(D/'topics.json')); M = json.load(open(D/'music/meta.json')); k, n = (int(x) for x in sys.argv[1:3]) if len(sys.argv) > 2 else (0, 1); bad = 0
for t in T[k::n]:
    f = D/f"out/{t['id']}.mp4"
    if not f.exists(): print(t['id'], 'MISSING'); bad += 1; continue
    p = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', f], capture_output=True, text=True).stdout); v = next(s for s in p['streams'] if s['codec_type'] == 'video'); a = next(s for s in p['streams'] if s['codec_type'] == 'audio')
    want = round(25 * 60 / M[t['track']]['bpm'] * 30); no = []
    if (v['width'], v['height'], v['codec_name'], v['pix_fmt'], a['codec_name']) != (720, 1280, 'h264', 'yuv420p', 'aac'): no.append('format')
    if abs(int(v['nb_frames']) - want) > 1: no.append(f"frames {v['nb_frames']} of {want}")
    if abs(float(a['duration']) - float(v['duration'])) > .12: no.append(f"sound {a['duration']} picture {v['duration']}")
    e = subprocess.run(['ffmpeg', '-v', 'info', '-nostats', '-i', f, '-af', 'ebur128=peak=true:framelog=quiet,silencedetect=n=-45dB:d=0.6', '-f', 'null', '-'], capture_output=True, text=True).stderr
    i = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1]); pk = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', e)[-1])
    if not -17.5 < i < -13 or pk > .3: no.append(f'loudness {i} peak {pk}')
    if 'silence_start' in e: no.append('silence')
    if re.search(r'error|corrupt|invalid', e, re.I): no.append('decode')
    c = cv2.VideoCapture(str(f)); last = None; still = run = dark = cnt = 0; lum = []
    while True:
        ok, x = c.read()
        if not ok: break
        cnt += 1; g = cv2.resize(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), (90, 160), interpolation=cv2.INTER_AREA).astype(np.int16); lum.append(g.mean())
        if g.std() < 6: dark += 1
        if last is not None: run = run + 1 if np.abs(g - last).mean() < .02 else 0; still = max(still, run)
        last = g
    if cnt != int(v['nb_frames']): no.append(f'decoded {cnt}')
    if dark: no.append(f'{dark} empty frames')
    if still > 24: no.append(f'still for {still} frames')
    j = cv2.imread(str(D/f"out/{t['id']}.jpg"))
    if j is None or j.shape[:2] != (1280, 720): no.append('cover')
    print(f"{t['id']:18} {f.stat().st_size/1e6:5.2f} MB {float(v['duration']):5.1f} s {i:6.1f} LUFS peak {pk:5.1f} light {min(lum):4.0f}-{max(lum):3.0f} still {still:2}", 'OK' if not no else 'LOOK: ' + ', '.join(no)); bad += bool(no)
print('part', k, 'to look at:', bad)
