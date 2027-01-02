"""Draws explorer/map.webp. Needs, beside it: t/6-x-y.png (Terrarium height tiles, x 43-49, y 25-31, from
https://s3.amazonaws.com/elevation-tiles-prod/terrarium/6/x/y.png) and ne_10m_land.json, ne_10m_rivers_lake_centerlines.json
(Natural Earth GeoJSON, public domain). Prints every spot's position for map.json."""
# relief map of the journey: land shaped by real heights, no modern borders
import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from math import *
Z=6;X0,Y0=43,25
big=Image.new('RGB',(7*256,7*256))
for x in range(7):
    for y in range(7): big.paste(Image.open(f't/6-{x+X0}-{y+Y0}.png').convert('RGB'),(x*256,y*256))
a=np.asarray(big,np.float32);h=a[...,0]*256+a[...,1]+a[...,2]/256-32768
def px(lon,lat): # mosaic px
    n=2**Z*256;return (lon+180)/360*n-X0*256,(1-asinh(tan(radians(lat)))/pi)/2*n-Y0*256
L,R,T,B=71.0,89.6,29.6,5.2
x0,y0=px(L,T);x1,y1=px(R,B);print('aspect',(x1-x0)/(y1-y0))
SC=2;W=int((x1-x0)*SC);H=int((y1-y0)*SC);print(W,H)
him=Image.fromarray(h).resize((W,H),Image.BICUBIC,box=(x0,y0,x1,y1));hh=np.asarray(him)
# land mask from Natural Earth, supersampled
land=Image.new('L',(W*2,H*2),0);dr=ImageDraw.Draw(land)
P=lambda p:tuple((v-o)*SC*2 for v,o in zip(px(p[0],max(-80,min(80,p[1]))),(x0,y0)))
for f in json.load(open('ne_10m_land.json'))['features']:
    g=f['geometry'];polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    for p in polys:
        q=np.array(p[0])
        if q[:,0].max()<L-1 or q[:,0].min()>R+1 or q[:,1].max()<B-1 or q[:,1].min()>T+1: continue
        dr.polygon([P(t) for t in p[0]],fill=255)
m=np.asarray(land.resize((W,H),Image.LANCZOS),np.float32)/255
hb=np.asarray(Image.fromarray(hh).filter(ImageFilter.GaussianBlur(1.1)) if 0 else him,np.float32)
from scipy.ndimage import gaussian_filter as gf
hb=gf(hh,1.2);ex=np.where(hb>1500,1.0,3.2)
gy,gx=np.gradient(gf(hh,1.3)*3.0/ (1+np.clip(hb,0,None)/1400));cell=2446/SC
nx,ny=-gx/cell*6,-gy/cell*6;nz=1;n=np.sqrt(nx**2+ny**2+1);sh=(nx*-.55+ny*-.6+.58)/n
sh=np.clip(sh/.58,.35,1.55)
def ramp(v,ks): return np.stack([np.interp(v,[k[0] for k in ks],[k[1][c] for k in ks]) for c in range(3)],-1)
col=ramp(hb,[(0,(126,132,86)),(150,(150,146,94)),(400,(176,154,98)),(800,(178,136,86)),(1600,(140,104,74)),(3000,(150,130,118)),(4500,(226,222,218)),(7000,(250,250,250))])
landc=np.clip(col*sh[...,None]**.9,0,255)
d=gf(m,16);sea=ramp(d,[(0,(20,48,66)),(.25,(28,70,88)),(.5,(56,116,126))])
out=landc*m[...,None]+sea*(1-m[...,None])
im=Image.fromarray(out.clip(0,255).astype(np.uint8))
# rivers
rv=Image.new('L',(W*2,H*2),0);dr=ImageDraw.Draw(rv);w={2:5,3:6,4:5,5:5,6:5,7:4}
for f in json.load(open('ne_10m_rivers_lake_centerlines.json'))['features']:
    g=f['geometry'];r=f['properties'].get('scalerank') or 9
    if not g or r>8: continue
    for l in (g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]):
        if any(L-1<p[0]<R+1 and B-1<p[1]<T+1 for p in l): dr.line([P(p) for p in l],fill=255,width=w.get(int(r),3),joint='curve')
r=np.asarray(rv.resize((W,H),Image.LANCZOS),np.float32)[...,None]/255*m[...,None]*.9
out=np.asarray(im,np.float32)*(1-r)+np.array((62,128,142))*r
im=Image.fromarray(out.clip(0,255).astype(np.uint8));im.save('india.png')
im.save('map.webp',quality=80,method=6)
pts=dict(ayodhya=(82.20,26.80),mithila=(85.92,26.73),ganga=(81.64,25.58),chitrakoot=(80.86,25.17),panchavati=(73.79,20.01),lepakshi=(77.61,13.80),hampi=(76.47,15.33),mahendra=(77.5,8.4),setu=(79.42,9.17),sita=(80.81,6.93))
for k,(a_,b_) in pts.items():
    u,v=px(a_,b_);print(k,round((u-x0)/(x1-x0)*100,2),round((v-y0)/(y1-y0)*100,2))
