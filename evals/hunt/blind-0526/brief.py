import sys,re
from see import *
tag=sys.argv[1]; lo,hi=map(int,sys.argv[2].split('-')); N,O=load(tag,'new'),load(tag,'old')
NOTE=re.compile(r"(I wrote that down under Notes\. I did not understand it, so I have done nothing else\.|Yeh Notes mein likh liya\. Samajh nahi aaya, isliye aur kuch nahi kiya gaya\.|Lo he apuntado en Notes\. No lo he entendido, así que no he hecho nada más\.)")
BA={'A':['14:00 Metformin','20:00 Metformin','07:00 Thyronorm','09:00 Telma'],'B':["20:00 Amma's Metformin",'21:00 Metformin','07:00 Thyronorm',"09:00 Amma's Telma"]}
def lines(r):
    L=[]
    for z in one(r):
        z=NOTE.sub('NOTE',z).replace('Medicine for somebody else','MED-OTHER').replace('A medicine for somebody else, ','OTHER ').replace('Medicine, ','ME ')
        z=re.sub(r'(ME|OTHER) (\d\d:\d\d) \2',r'\1 \2',z)
        if z.startswith('  = today'):
            rows=[re.sub(r' open$','',x) for x in z[11:].split(' | ')]; extra=[x for x in rows if x not in BA[r['base']]]; miss=[x for x in BA[r['base']] if x not in rows]
            z='  = '+' | '.join(extra)+((' MISSING '+' | '.join(miss)) if miss else '') if extra or miss else ''
        z=re.sub(r"^  \* do (\w+) .*?(\[\(.*)$",r"  * dose \1 \2",z)
        if z: L.append(z)
    return L
def same(x): return [re.sub(r' (\w+) (rings at .* as before\.|pehle ki tarah .*|stays as it is.*)$','',re.sub(r'\b\w{4} \[\(','[(',z)) for z in x]
quiet=[]
for n in range(lo,hi+1):
    if n not in N: continue
    x,y=lines(N[n]),lines(O[n]); r=N[n]
    print(f"#{n} {r['lang'][:2]}{r['base']} {r['t']} «{r['means']}»"); print('\n'.join(x))
    if same(x)!=same(y): print('   OLD:'); print('\n'.join('  '+z for z in y if z not in x) or '   (fewer lines)')
