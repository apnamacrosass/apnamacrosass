# the moving name inside the videos: out/ID.mp4 becomes marked/ID.mp4, with the name at the same places as print() in js/feed-safe.js
import json,subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont
os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('marked',exist_ok=True)
W,H,T=720,1280,'HumindHub · @apnamacrosass'; SPOTS=[[.66,.52],[.36,.68],[.64,.24],[.5,.44],[.3,.58],[.68,.7],[.4,.2],[.32,.34]]
FONT='/usr/share/fonts/opentype/inter/Inter-Bold.otf'; size=36.0; w=ImageFont.truetype(FONT,36).getlength(T); size*=min(1,W*.62/w)
S=4; f=ImageFont.truetype(FONT,round(size*S)); w=f.getlength(T)/S; bw=int(w+size); bh=int(size*1.8)
im=Image.new('RGBA',(bw*S,bh*S),(0,0,0,0)); d=ImageDraw.Draw(im); c=(bw*S/2,bh*S/2)
d.text(c,T,font=f,anchor='mm',fill=(0,0,0,150),stroke_width=round(size/10*S),stroke_fill=(0,0,0,150)); top=Image.new('RGBA',im.size,(0,0,0,0)); ImageDraw.Draw(top).text(c,T,font=f,anchor='mm',fill=(255,255,255,255)); im=Image.alpha_composite(im,top).resize((bw,bh),Image.LANCZOS)
im.putalpha(im.getchannel('A').point(lambda a:round(a*.7))); im.save('mark.png'); half=w/2+size*.4
def pick(v):
    e=str(v[-1])
    for i in range(len(v)-2,-1,-1): e=f'if(eq(mod(floor(t/3),8),{i}),{v[i]},{e})'
    return e
X=pick([round(max(half,min(W-half,a*W))-bw/2) for a,b in SPOTS]); Y=pick([round(b*H-bh/2) for a,b in SPOTS])
def one(i):
    o=f'marked/{i}.mp4'
    if os.path.exists(o) and os.path.getsize(o)>1e5: return i
    r=subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{i}.mp4','-i','mark.png','-filter_complex',f"[0:v][1:v]overlay=x='{X}':y='{Y}':eval=frame,format=yuv420p",'-c:v','libx264','-preset','slow','-crf','25','-x264-params','aq-mode=3','-maxrate','1500k','-bufsize','3000k','-threads','1','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-c:a','copy','-map_metadata','-1','-movflags','+faststart',o+'.tmp.mp4'],capture_output=True,text=True)
    if r.returncode: return f'BAD {i} {r.stderr[:200]}'
    os.replace(o+'.tmp.mp4',o); return i
ids=sys.argv[1:] or [e['name'] for e in json.load(open('order.json'))]
with ThreadPoolExecutor(4) as p:
    for n,i in enumerate(p.map(one,ids),1): print(n,i,flush=True)
print('MARKED',len(ids),round(size,1),round(w),flush=True)
