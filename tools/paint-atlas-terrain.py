"""Paint the continuous 3D texture from the two georeferenced visitor maps. Requires NumPy and Pillow."""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
root=Path(__file__).resolve().parents[1]/'docs'
layout=json.loads((root/'world/layout.json').read_text());w,d=layout['width'],layout['depth']
W=2400;H=round(W*d/w);scale=W/w
x=(np.arange(W)[None,:]+.5)/scale-w/2
z=(np.arange(H)[:,None]+.5)/scale-d/2
t=np.clip((x+70)/110,0,1)
shade=3*np.cos(x*.15+z*.12)+4*np.sin(x*.25-z*.18)+4*np.sin(z*.3)
ground=(np.array([223,192,117])[None,None,:]*(1-t[:,:,None])+np.array([168,202,118])[None,None,:]*t[:,:,None])+shade[:,:,None]
def smooth(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
# Use world coordinates for both the texture and the live ministry pins.
for city,r in layout['cities'].items():
 src=np.asarray(Image.open(root/'cities'/f'{city}-geo.webp').convert('RGB'))
 u=(x-r['west'])/r['width'];v=(z-r['north'])/r['depth']
 sample=src[np.clip((v*src.shape[0]).astype(int),0,src.shape[0]-1),np.clip((u*src.shape[1]).astype(int),0,src.shape[1]-1)]
 edge=np.minimum(np.minimum(u,1-u)*r['width'],np.minimum(v,1-v)*r['depth'])
 drift=1.6*np.sin(z*.39+x*.13)+1.1*np.cos(z*.21-x*.43)
 a=smooth((edge+drift+.6)/6)[:,:,None]
 ground=ground*(1-a)+sample*a
# Woodland washes follow the relief on the perimeter and blend into the central gardens.
hills=np.zeros((H,W))
for cx,cz,rx,rz in [(-76,-31,16,9),(-54,-38,19,8),(-15,-37,13,9),(49,-42,18,7),(-68,34,17,8)]:
 hills+=np.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2))
a=(.84*smooth(hills*.96))[:,:,None]
woods=np.array([105,165,96])[None,None,:]+shade[:,:,None]*1.15
ground=ground*(1-a)+woods*a
rng=np.random.default_rng(42)
im=Image.fromarray(np.uint8(np.clip(ground+rng.normal(0,1.1,(H,W,1)),0,255)))
draw=ImageDraw.Draw(im)
def point(x,z):return ((x+w/2)*scale,(z+d/2)*scale)
def trail(z):return -6+2.6*math.sin(z*.125)+1.5*math.sin(.26*z)
path=[point(trail(z),z) for z in np.arange(-44.,44.,.12)]
draw.line(path,fill='#cbb762',width=12,joint='curve')
draw.line(path,fill='#ffe3a0',width=8,joint='curve')
im.save(root/'world/terrain.webp',quality=90,method=6)
