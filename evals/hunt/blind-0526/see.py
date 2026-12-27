import json,sys,re,collections,glob
def load(tag,f):
    R=[]
    for g in sorted(glob.glob(f'{tag}-{f}.[0-9]')): R+=json.load(open(g))
    return {r['n']:r for r in R}
D=['Mo28','Tu29','We30','Th31','Fr01','Sa02','Su03','Mo04','Tu05','We06']
def dd(s): 
    m,d=int(s[5:7]),int(s[8:10]); i=(d-28) if m==12 else d+3; return D[i] if 0<=i<len(D) else s[5:10]
def sched(E):
    o=set()
    for x in E:
        m=re.search(r'(\d\d:\d\d)$',x['title']); t=m[1] if m else x['at'][11:]
        o.add((('?' if x['after'] else '')+(x['name'] or x['title']),t,dd(x['at'])))
    return o
def fold(o):
    g=collections.defaultdict(list)
    for n,t,d in sorted(o,key=lambda z:(z[0],z[1],D.index(z[2]) if z[2] in D else 99)): g[(n,t)].append(d)
    return '; '.join(f"{n} {t} {'all' if len(v)>=8 else ','.join(v)}" for (n,t),v in g.items())
def one(r):
    if r.get('fails'): return ['FAILS '+r['fails'][:300]]
    L=[]
    for l in r['log']:
        if 'clock' in l: L.append(f"  [{l['clock'][5:]}]"); continue
        w=l.get('say') and f"  > {l['say']}" or (f"  BASE {l['base']}" if 'base' in l else f"  # press {l.get('press')}")
        if 'none' in l: L.append(w+f"  -- NO SUCH BUTTON {l['none']}"); continue
        d=l.get('done') or {}
        L.append(w+f"  => [{l.get('state','')}] {l.get('line','')}"+(' CARE' if l.get('care') else '')+(f" ? {l['q']['text']} {[o[1] for o in l['q']['options']]}" if l.get('q') else '')+(f" rows{l['rows']}" if l.get('rows') and l.get('state')!='done' else '')+(f" lists{l['lists']}" if l.get('lists') else '')+(f" foot:{l['foot']}" if l.get('foot') else '')+(f" done:{d.get('line')}" if d.get('line') else ''))
    a,b=sched(r['before']),sched(r['after']); past={x for x in a if False}
    # what is only gone because the clock moved
    nowd=r['now']; gone={x for x in a-b if (x[2],x[1])>=(dd(nowd),'00:00') or True}; gone={x for x in gone if not (D.index(x[2])<D.index(dd(nowd)) or (x[2]==dd(nowd) and x[1]<=nowd[11:] and nowd[:10]!=''and nowd[11:]>=x[1] and False))}
    new={x for x in b-a if not x[2] in ('We06','Tu05') or not any((x[0],x[1],q) in a for q in D)}
    if gone: L.append('  - silent now: '+fold(gone))
    if new: L.append('  + rings now: '+fold(new))
    nm={}
    for h in r['haps']:
        L.append(f"  * {h.get('act')} {h.get('state')} {h.get('text','')[:60]} {h.get('slot','') or h['when'].get('day','')} {h.get('thing','')[:4]} {[(e.get('n'),e.get('unit')) for e in h.get('effects',[])]}")
    done=[x for x in r['day'] if ' done' in x or 'skip' in x or 'dropped' in x]
    L.append('  = today: '+' | '.join(re.sub(r'\{"from":"(\d\d:\d\d)"[^}]*\}',r'\1',x) for x in r['day']))
    return L
if __name__=='__main__':
    tag=sys.argv[1]; lo,hi=map(int,sys.argv[2].split('-')); N,O=load(tag,'new'),load(tag,'old')
    for n in range(lo,hi+1):
        if n not in N: continue
        r=N[n]; print(f"#{n} {r['lang']} {r['base']} {r['t']} MEANS: {r['means']}"); x,y=one(r),one(O[n]); print('\n'.join(x))
        if x!=y and [re.sub(r' \w{4} \[',' [',z) for z in x]!=[re.sub(r' \w{4} \[',' [',z) for z in y]: print('  ~~ OLD:'); print('\n'.join('  '+z for z in y))
