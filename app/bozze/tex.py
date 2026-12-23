import numpy as np, sys
from PIL import Image
rng=np.random.default_rng(7)
def noise(h,w,cell,seed):
    r=np.random.default_rng(seed); g=r.random((int(h/cell)+4,int(w/cell)+4)); 
    y=np.arange(h)/cell; x=np.arange(w)/cell; yi=y.astype(int); xi=x.astype(int); f=lambda t:t*t*t*(t*(t*6-15)+10)
    fy=f(y-yi)[:,None]; fx=f(x-xi)[None]; a=g[yi][:,xi];b=g[yi][:,xi+1];c=g[yi+1][:,xi];d=g[yi+1][:,xi+1]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
STOP=[(0,(20,17,28)),(.22,(33,26,54)),(.42,(74,61,116)),(.56,(140,122,176)),(.66,(176,160,196)),(.74,(188,206,120)),(.84,(198,245,60)),(1,(218,255,96))]
def color(t):
    xs=[s[0] for s in STOP]; return np.stack([np.interp(t,xs,[s[1][k] for s in STOP]) for k in range(3)],-1)
def make(w,h,blobs,seed,warp=.16,grain=.075,base=.12):
    """blobs: (cx,cy,rx,ry,angolo,forza) in unità di larghezza"""
    y,x=np.mgrid[0:h,0:w]/w
    s=w*.55
    wx=(noise(h,w,s,seed)-.5)*2*warp+(noise(h,w,s/2.3,seed+1)-.5)*warp*.6; wy=(noise(h,w,s,seed+2)-.5)*2*warp+(noise(h,w,s/2.3,seed+3)-.5)*warp*.6
    X=x+wx;Y=y+wy; t=np.full((h,w),base)
    for cx,cy,rx,ry,a,f in blobs:
        a=np.deg2rad(a); dx=X-cx;dy=Y-cy; u=(dx*np.cos(a)+dy*np.sin(a))/rx; v=(-dx*np.sin(a)+dy*np.cos(a))/ry
        t+=f*np.exp(-(u*u+v*v)**1.12)
    r=np.random.default_rng(seed+9); g=r.normal(0,1,(h,w))
    t=np.clip(t+g*grain*(.55+1.1*np.exp(-((t-.6)/.28)**2)),0,1)
    return Image.fromarray(np.clip(color(t)+r.normal(0,3.5,(h,w,1)),0,255).astype('uint8'))
