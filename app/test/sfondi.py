"""Sfondi originali delle grafiche: python3 app/test/sfondi.py [cartella]  (servono numpy e pillow).
Ogni sfondo è un campo di forme morbide tradotto in colori. La grana è una piccola piastrella comune, applicata dal CSS."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

W, H = 400, 800
Y, X = np.mgrid[0:H, 0:W] / W

def rumore(cella, seme):
    g = np.random.default_rng(seme).random((int(2 / cella) + 4, int(1 / cella) + 4)); y, x = Y / cella, X / cella
    yi, xi = y.astype(int), x.astype(int); s = lambda t: t * t * t * (t * (t * 6 - 15) + 10); fy, fx = s(y - yi), s(x - xi)
    return ((g[yi, xi] * (1 - fx) + g[yi, xi + 1] * fx) * (1 - fy) + (g[yi + 1, xi] * (1 - fx) + g[yi + 1, xi + 1] * fx) * fy) - .5

def piega(q, seme):
    """Coordinate leggermente mosse: toglie la regolarità alle forme."""
    return X + rumore(.6, seme) * q + rumore(.25, seme + 1) * q * .3, Y + rumore(.6, seme + 2) * q + rumore(.25, seme + 3) * q * .3

def nastro(p, punti, forma=2):
    """Pennellata lungo i punti (x, y, larghezza): 1 al centro, 0 lontano."""
    x, y = p; punti = curva(punti); m = np.zeros_like(x)
    for (x0, y0, r0), (x1, y1, r1) in zip(punti, punti[1:]):
        dx, dy = x1 - x0, y1 - y0; k = np.clip(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        d = np.hypot(x - x0 - k * dx, y - y0 - k * dy) / (r0 + (r1 - r0) * k); m = np.maximum(m, np.exp(-d ** forma))
    return m

def curva(p, n=9):
    if len(p) < 3: return p if len(p) == 2 else [p[0], (p[0][0] + 1e-3, p[0][1], p[0][2])]
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t ** 2 + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3))
    o = np.array(o + [p[-1]]); o[:, 2] = np.maximum(o[:, 2], .012); return [tuple(v) for v in o]

def tinta(t, scala):
    c = [[int(h[i:i + 2], 16) for i in (1, 3, 5)] for _, h in scala]; x = [s for s, _ in scala]
    return np.stack([np.interp(np.clip(t, 0, 1), x, [v[k] for v in c]) for k in range(3)], -1)
def morbido(a, q):
    """Sfocatura gaussiana, q in unità di larghezza: fonde le giunzioni tra le pennellate."""
    n = int(q * W * 3) + 1; k = np.exp(-(np.arange(-n, n + 1) / (q * W)) ** 2 / 2); k /= k.sum()
    for asse in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, mode='edge'), k, 'valid'), asse, a)
    return a
def sopra(sotto, colore, m): return sotto * (1 - m[..., None]) + colore * m[..., None]
somma = lambda *a: 1 - np.prod([1 - v for v in a], axis=0)

def laguna():
    p = piega(.1, 1)
    t = somma(nastro(p, [(-.1, -.1, .58), (.14, .3, .64), (.0, .72, .42), (-.05, 1.05, .42), (-.02, 1.55, .42), (.0, 2.1, .5)], 2.8), nastro(p, [(1.28, .9, .34), (1.12, 1.3, .45), (1.3, 1.75, .28), (1.4, 2.1, .3)], 2.8)); t = morbido(t, .035)
    return tinta(t, [(0, '#1E3037'), (.16, '#1F2F3A'), (.27, '#1E3654'), (.38, '#0C6480'), (.52, '#0F8C9A'), (.68, '#19B7BD'), (.82, '#6FD3D3'), (.93, '#B4DEDF'), (1, '#C6E0E2')])

def tramonto():
    p = piega(.1, 11); base = tinta(np.clip(.5 + rumore(.7, 5) * .9, 0, 1), [(0, '#D8CFA0'), (.5, '#D3CDA2'), (1, '#D9D9AE')])
    verde = somma(nastro(p, [(.38, .22, .15), (.72, .18, .15)]), nastro(p, [(-.05, 1.3, .18), (.12, 1.1, .2), (.42, .93, .12)]) * .95, nastro(p, [(.35, 1.75, .2), (.6, 1.95, .2)]) * .35)
    verde = morbido(verde, .05)
    base = sopra(base, tinta(verde, [(0, '#C9C79A'), (.6, '#A3B787'), (1, '#80B083')]), np.clip(verde * 1.5, 0, 1))
    t = somma(nastro(p, [(-.1, -.08, .34), (.35, -.12, .24), (.62, -.1, .08)], 2.4), nastro(p, [(-.1, .3, .26), (-.1, .7, .28)], 2.4), nastro(p, [(-.1, .72, .26), (.2, .64, .25), (.46, .6, .17)], 2.6), nastro(p, [(1.04, 1.2, .34), (1.08, 1.42, .3)], 2.5), nastro(p, [(1.1, 1.75, .2), (1.02, 1.62, .15)]) * .6, nastro(p, [(-.12, 1.95, .34), (.1, 2.1, .3)], 2.4))
    t = morbido(t, .03)
    return sopra(base, tinta(t, [(0, '#C9A860'), (.25, '#D9A050'), (.42, '#EBA24A'), (.6, '#DE7434'), (.78, '#C2482C'), (.93, '#96301F'), (1, '#8C2B20')]), np.clip((t - .06) / .3, 0, 1) ** 1.1)

def onda():
    p = piega(.03, 21); o = tinta(np.clip(1 - nastro(p, [(-.12, -.1, .34), (.12, .1, .3), (-.06, .6, .16), (-.1, 1.2, .14), (-.12, 2.1, .16)], 3), 0, 1), [(0, '#A8957C'), (.35, '#9C8F78'), (.62, '#2F7078'), (.8, '#1F4668'), (1, '#1C2A42')])
    def forma(o, m, centro, bordo, netto):
        k = np.clip((m - .5) * netto + .5, 0, 1); k = k * k * (3 - 2 * k); o = sopra(o, np.array([int(bordo[i:i + 2], 16) for i in (1, 3, 5)], float), np.clip(np.clip((m - .5) * netto + 1.2, 0, 1) * 1, 0, 1)); return sopra(o, np.array([int(centro[i:i + 2], 16) for i in (1, 3, 5)], float), k)
    pesca = np.maximum(nastro(p, [(.27, .8, .2), (.3, 1.15, .2), (.31, 1.5, .16), (.3, 2.1, .14)], 3), nastro(p, [(.3, 1.02, .22), (.52, 1.28, .2), (.72, 1.36, .22), (.87, 1.1, .17), (.88, .7, .13), (.83, .2, .1), (.84, -.1, .12)], 3))
    blu = np.maximum(nastro(p, [(1.12, -.1, .27), (1.1, .4, .19), (1.16, .9, .2), (1.12, 1.4, .3), (.95, 1.9, .42)], 3), nastro(p, [(.52, 1.5, .11), (.58, 1.75, .2), (.72, 2.1, .3)], 3))
    pesca, blu = morbido(pesca, .03), morbido(blu, .035)
    o = forma(o, pesca, '#EDBE88', '#1F6E96', 6)
    m = np.clip((blu - .18) / .55, 0, 1); return sopra(o, tinta(m, [(0, '#C9AC80'), (.35, '#6E8E8A'), (.65, '#1D72A8'), (1, '#0C69B4')]), np.clip(m * 2.2, 0, 1))

def fiamma():
    p = piega(.06, 31)
    luce = somma(nastro(p, [(.16, .32, .1), (.15, .75, .17), (.3, 1.2, .16), (.42, 1.6, .22), (.6, 1.95, .36)], 2.2), nastro(p, [(-.05, .98, .08), (.2, .74, .12), (.48, .52, .1), (.74, .33, .08)], 2), nastro(p, [(.58, .1, .1), (.78, .1, .14), (.92, .36, .14), (1.06, .6, .16)], 2.2), nastro(p, [(.75, .1, .12), (.82, .38, .1), (.98, .66, .1)]) * .5, nastro(p, [(.5, 1.75, .2), (.85, 1.62, .14), (1.1, 1.4, .14)]) * .75)
    fuoco = somma(nastro(p, [(-.03, 1.0, .02), (.12, .8, .06), (.3, .62, .05), (.52, .46, .018)], 2), nastro(p, [(.14, .62, .05), (.17, .8, .1), (.23, 1.02, .07), (.28, 1.12, .03)], 2.2), nastro(p, [(.7, .03, .02), (.9, .06, .08), (1.02, .22, .11), (1.08, .42, .06)], 2.2), nastro(p, [(.5, 1.62, .05), (.62, 1.86, .16), (.85, 2.02, .22)], 2.2))
    luce, fuoco = morbido(luce, .025), morbido(fuoco, .007)
    o = tinta(luce, [(0, '#0637A0'), (.2, '#0A48AE'), (.42, '#2E8FDB'), (.6, '#7FD3FA'), (.8, '#C4ECFA'), (1, '#EAF1F4')])
    return sopra(o, tinta(fuoco, [(0, '#F3E4D8'), (.3, '#F2A25A'), (.55, '#E8661A'), (.75, '#D9562A'), (.9, '#EFA48E'), (1, '#F6EAE6')]), np.clip(fuoco * 3.2 - .12, 0, 1))

def porcellana():
    p = piega(.2, 43)
    t = somma(nastro(p, [(.35, -.08, .16), (.45, .1, .1)], 2.2), nastro(p, [(.02, .47, .07), (.2, .48, .06), (.42, .34, .08), (.55, .34, .03)], 2), nastro(p, [(.16, .62, .1), (.3, .74, .17), (.56, .68, .06)], 2.2), nastro(p, [(.3, .92, .05), (.62, .84, .1), (.94, .8, .04)], 2) * .85, nastro(p, [(-.02, .2, .05), (.08, .12, .08)]) * .5, nastro(p, [(.72, .42, .06), (1.05, .4, .06)]) * .45, nastro(p, [(.05, 1.05, .07)]) * .85, nastro(p, [(.45, 1.02, .03), (.62, 1.07, .06), (.75, 1.06, .03)]) * .7, nastro(p, [(-.02, 1.25, .1), (.2, 1.13, .06), (.42, 1.14, .05)]) * .85, nastro(p, [(.0, 1.25, .12), (.16, 1.38, .08), (.4, 1.5, .08)]) * .75, nastro(p, [(.45, 1.36, .1), (.72, 1.3, .11), (1.0, 1.33, .03)], 2.2) * .8, nastro(p, [(.2, 1.68, .06), (.45, 1.64, .1), (.66, 1.65, .04)], 2.2), nastro(p, [(-.05, 1.6, .1), (.0, 1.9, .14), (.4, 1.94, .08)]) * .7, nastro(p, [(-.05, .8, .4), (.05, 1.5, .42)]) * .42)
    t = morbido(somma(t, .5 * morbido(t, .1) * np.clip(1.15 - X, 0, 1)), .018)
    t = t * (1 - .85 * nastro(p, [(.3, .58, .02), (.52, .56, .035), (.65, .66, .04), (.52, .79, .025), (.28, .92, .02)], 2))
    return tinta(t, [(0, '#F5F6F7'), (.15, '#DDE4EE'), (.35, '#A9BCDD'), (.6, '#5F82C4'), (.8, '#2350AC'), (1, '#0A3AA2')])

def magma():
    p = piega(.07, 51)
    t = .5 + .1 * rumore(.4, 9) * 2
    buio = somma(nastro(p, [(-.1, .1, .3), (.25, .22, .22), (.55, .42, .13), (.7, .52, .07)], 2.4), nastro(p, [(.55, .1, .04), (.8, .12, .06), (1.1, .19, .08)], 2.4), nastro(p, [(.0, .62, .06), (.28, .73, .05)], 2), nastro(p, [(-.1, .92, .06), (.35, 1.02, .08), (.62, 1.25, .1), (.62, 1.48, .12), (.3, 1.62, .13), (-.1, 1.55, .15)], 2.6), nastro(p, [(-.1, 1.32, .14), (.25, 1.38, .16)], 2.4), nastro(p, [(.62, .9, .05), (.82, 1.02, .06), (.96, 1.2, .05)], 2.2), nastro(p, [(.8, .84, .03), (1.1, .96, .05)], 2.2))
    caldo = somma(nastro(p, [(.2, .5, .09), (.42, .6, .11), (.64, .68, .1), (.72, .8, .04)], 3), nastro(p, [(.66, .7, .04), (.85, .84, .02), (1.1, .92, .02)], 2.4), nastro(p, [(-.05, .73, .08), (.15, .8, .08), (.36, .86, .06), (.55, .97, .02)], 3), nastro(p, [(1.08, 1.03, .13), (1.1, 1.22, .12)], 3), nastro(p, [(1.02, -.06, .1)], 2), nastro(p, [(1.12, 1.95, .16)], 2.4), nastro(p, [(-.06, 1.1, .03), (.2, 1.12, .012)], 2) * .5)
    buio, caldo = morbido(buio, .018), morbido(caldo, .012)
    o = tinta(np.clip(t * (1 - buio) + .5 * np.clip(caldo * 3, 0, 1) * (1 - .3 * buio), 0, 1), [(0, '#02020C'), (.14, '#070A2C'), (.3, '#123C6E'), (.48, '#1F7CA8'), (.65, '#35A9C8'), (.85, '#5CC9DA'), (1, '#8FD0D2')])
    return sopra(o, tinta(caldo, [(0, '#8FC4C2'), (.4, '#C99C92'), (.6, '#DE5A5A'), (.8, '#DB2F45'), (1, '#CC2355')]), np.clip((caldo - .2) / .3, 0, 1))

SFONDI = dict(laguna=laguna, tramonto=tramonto, onda=onda, fiamma=fiamma, porcellana=porcellana, magma=magma)
if __name__ == '__main__':
    dove = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'grafica'
    for nome, f in SFONDI.items(): Image.fromarray(np.clip(f(), 0, 255).astype('uint8')).save(dove / f'{nome}.webp', quality=88, method=6)
    r = np.random.default_rng(3).normal(0, 1, (180, 180)); a = np.clip(np.abs(r) * 21, 0, 70)
    Image.fromarray(np.stack([(r > 0) * 255] * 3 + [a], -1).astype('uint8'), 'RGBA').save(dove / 'grana.webp', quality=50, alpha_quality=60, method=6)
