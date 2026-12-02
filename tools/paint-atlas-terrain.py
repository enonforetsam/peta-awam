"""Paint the continuous 3D texture from the two georeferenced visitor maps. Requires NumPy and Pillow."""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
root=Path(__file__).resolve().parents[1]/'docs'
layout=json.loads((root/'world/layout.json').read_text());w,d=layout['width'],layout['depth']
W=2400;H=round(W*d/w);scale=W/w
x=(np.arange(W)[None,:]+.5)/scale-w/2
z=(np.arange(H)[:,None]+.5)/scale-d/2
t=np.clip((x+70)/110,0,1)
shade=3*np.cos(x*.15+z*.12)+4*np.sin(x*.25-z*.18)+4*np.sin(z*.3)
ground=(np.array([154,176,101])[None,None,:]*(1-t[:,:,None])+np.array([162,183,112])[None,None,:]*t[:,:,None])+shade[:,:,None]
def smooth(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def printed_stock(sample):
 # Screen the geographic artwork onto muted stock, so the buildings hold the strongest colours.
 rgb=sample.astype(np.float32);r,g,b=rgb.transpose(2,0,1)
 light=(.30*r+.57*g+.13*b)-175
 def stock(base):
  return np.array(base)[None,None,:]+light[:,:,None]*np.array([.47,.49,.36])
 def mix(a,b,t):
  t=t[:,:,None];return a*(1-t)+b*t
 paper=mix(rgb,stock([139,166,95]),.34*np.ones_like(g))
 warm=smooth((r-g-4)/32)
 paper=mix(paper,stock([190,176,121]),warm*.88)
 road=smooth((g-206)/33)*smooth((r-210)/35)*smooth((g-b-56)/33)
 paper=mix(paper,stock([222,208,157]),road)
 water=smooth((g-r-24)/46)*smooth((b-g+29)/32)
 paper=mix(paper,stock([61,159,151]),water*.87)
 # Keep narrow geographic streams legible. Only larger bodies get an exposed rim and inset shadow.
 mask=Image.fromarray(np.uint8(water*255))
 def coverage(filtered):
  return np.asarray(filtered,dtype=np.float32)/255
 wide=smooth((coverage(mask.filter(ImageFilter.BoxBlur(5)))-.39)/.32)
 inner=coverage(mask.filter(ImageFilter.MinFilter(7)))
 shore=np.clip(water-inner,0,1)*wide
 paper=mix(paper,stock([203,186,141]),shore*.90)
 shadow=np.clip(inner-coverage(mask.filter(ImageFilter.MinFilter(11))),0,1)*wide
 return mix(paper,stock([48,120,112]),shadow*.73)
# Use world coordinates for both the texture and the live ministry pins.
for city,r in layout['cities'].items():
 src=np.asarray(Image.open(root/'cities'/f'{city}-geo.webp').convert('RGB'))
 u=(x-r['west'])/r['width'];v=(z-r['north'])/r['depth']
 sample=src[np.clip((v*src.shape[0]).astype(int),0,src.shape[0]-1),np.clip((u*src.shape[1]).astype(int),0,src.shape[1]-1)]
 edge=np.minimum(np.minimum(u,1-u)*r['width'],np.minimum(v,1-v)*r['depth'])
 drift=2.2*np.sin(z*.31+x*.11)+1.4*np.cos(z*.24-x*.29)
 a=smooth((edge+drift+1.1)/8)[:,:,None]
 ground=ground*(1-a)+printed_stock(sample)*a
# Woodland washes follow the relief on the perimeter and blend into the central gardens.
hills=np.zeros((H,W))
for cx,cz,rx,rz in [(-76,-31,16,9),(-54,-38,19,8),(-15,-37,13,9),(49,-42,18,7),(-68,34,17,8)]:
 hills+=np.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2))
a=(.84*smooth(hills*.96))[:,:,None]
woods=np.array([108,151,89])[None,None,:]+shade[:,:,None]*1.15
ground=ground*(1-a)+woods*a
rng=np.random.default_rng(42)
im=Image.fromarray(np.uint8(np.clip(ground+rng.normal(0,1.1,(H,W,1)),0,255)))
draw=ImageDraw.Draw(im)
def point(x,z):return ((x+w/2)*scale,(z+d/2)*scale)
def trail(z):return -6+2.6*math.sin(z*.125)+1.5*math.sin(.26*z)
path=[point(trail(z),z) for z in np.arange(-44.,44.,.12)]
draw.line(path,fill='#ae9766',width=12,joint='curve')
draw.line(path,fill='#edd5a0',width=8,joint='curve')
im.save(root/'world/terrain.webp',quality=90,method=6)
