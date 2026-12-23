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

# Uso: python3 app/test/texture.py  (servono numpy e pillow). Rigenera sfondo, dettaglio e icone.
if __name__ == '__main__':
    from pathlib import Path
    from PIL import ImageDraw, ImageOps
    qui = Path(__file__).resolve().parent.parent; g = qui / 'grafica'; ic = qui / 'icone'
    make(620, 1240, [(1.06, .13, .3, .17, -38, .95), (.42, .2, .5, .1, -30, .46), (.05, .62, .5, .13, -34, .55), (1.0, .95, .45, .17, -38, .58), (.1, 1.35, .5, .17, -30, .55), (.9, 1.75, .5, .16, -30, .6)], 41).save(g / 'sfondo.webp', quality=42, method=6)
    make(500, 500, [(.3, .3, .42, .16, -35, .95), (.85, .75, .4, .2, -35, .95), (.1, .95, .3, .14, -20, .6)], 31, grain=.09).save(g / 'texture.webp', quality=60, method=6)
    # Icona: manubrio con la texture su blocco lime.
    N = 1024
    def icona(scala):
        m = Image.new('L', (N, N), 0); d = ImageDraw.Draw(m)
        def r(x0, y0, x1, y1, k): d.rounded_rectangle([N / 2 + v * N * scala for v in (x0, y0, x1, y1)], k * N * scala, fill=255)
        r(-.3, -.055, .3, .055, .01)
        for s in (-1, 1):
            r(*sorted((s * .16, s * .30))[:1], -.29, *sorted((s * .16, s * .30))[1:], .29, .05); r(*sorted((s * .325, s * .43))[:1], -.18, *sorted((s * .325, s * .43))[1:], .18, .04)
        t = make(512, 512, [(.24, .42, .34, .1, -40, .62), (.8, .66, .34, .1, -40, .62)], 52, warp=.08, grain=.05, base=.14).resize((N, N))
        o = Image.new('RGB', (N, N), (198, 245, 60)); o.paste(t, (0, 0), m.rotate(24, resample=Image.BICUBIC)); return o
    for nome, lato, sc in (('icona-180', 180, .92), ('icona-192', 192, .92), ('icona-512', 512, .92), ('icona-512-maschera', 512, .74)):
        icona(sc).resize((lato, lato), Image.LANCZOS).quantize(48, dither=Image.Dither.NONE).save(ic / f'{nome}.png', optimize=True)
