from tex import make
import os
# A: pagina intera, forte in alto a destra e in basso, scura dietro il titolo
make(780,1690,[(1.08,.12,.4,.2,-35,.95),(.35,.62,.75,.15,-32,.62),(1.0,1.0,.4,.22,-40,.7),(.05,1.75,.6,.24,-30,.85),(.85,1.95,.3,.2,10,.55)],11).save('a.png')
# B: testata larga e densa
make(780,960,[(.86,.36,.62,.17,-27,.98),(.3,.62,.3,.09,-34,.5),(1.05,.95,.4,.2,-30,.8),(.0,1.15,.4,.12,-15,.45)],23).save('b.png')
# C: tassello per dettagli
make(500,500,[(.3,.3,.42,.16,-35,.95),(.85,.75,.4,.2,-35,.95),(.1,.95,.3,.14,-20,.6)],31,grain=.09).save('c.png')
from PIL import Image
for n,q in (('a',52),('b',55),('c',60)):
    Image.open(n+'.png').save(f'{n}.webp',quality=q,method=6); print(n,os.path.getsize(n+'.webp')//1024,'kB')
im=[Image.open(n+'.webp').convert('RGB') for n in 'abc'];o=Image.new('RGB',(2100,1690));x=0
for i in im:o.paste(i,(x,0));x+=i.width+20
o.resize((1050,845)).save('tex.png')
