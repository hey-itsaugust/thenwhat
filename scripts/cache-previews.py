"""Cache publisher-supplied preview images only; never videos or audio.
Images are optional. A failed image fetch retains the text source preview."""
import json, pathlib, io, urllib.parse, urllib.request, concurrent.futures
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[1]; imgdir=root/'dist/previews'; imgdir.mkdir(exist_ok=True)
files=[p for p in (root/'curation').glob('*.json') if not p.name.startswith('starter-')]; work=[]
for f in files:
 d=json.loads(f.read_text())
 for id,r in d['resources'].items():
  if isinstance(r.get('previewImage'),str) and r['previewImage'].startswith('https://'):
   work.append((id,r['previewImage']))
def get(item):
 id,url=item
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; thenwhat preview checker)'})
  with urllib.request.urlopen(req,timeout=15) as r:
   if not r.headers.get('Content-Type','').lower().startswith('image/'): return id,None,'Not an image'
   raw=r.read(8*1024*1024+1)
   if len(raw)>8*1024*1024:return id,None,'Too large'
  im=Image.open(io.BytesIO(raw));im.load()
  if im.width<100 or im.height<70:return id,None,'Small placeholder'
  if im.width*im.height>20_000_000:return id,None,'Too many pixels'
  if im.mode in ('RGBA','LA'):
   bg=Image.new('RGB',im.size,'white');bg.paste(im,mask=im.getchannel('A'));im=bg
  else: im=im.convert('RGB')
  im.thumbnail((480,360))
  local=f'previews/{id}.jpg';im.save(root/'dist'/local,'JPEG',quality=79,optimize=True)
  return id,local,'HTTP 200 publisher image'
 except Exception as e:return id,None,type(e).__name__
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:results=list(ex.map(get,work))
mapped={id:file for id,file,status in results if file}
for f in files:
 d=json.loads(f.read_text())
 for id,r in d['resources'].items():
  if id in mapped:r['previewLocal']=mapped[id]
  else:r.pop('previewLocal',None)
 f.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(results,ensure_ascii=False));print('Cached',len(mapped),'of',len(work),'publisher previews.')
