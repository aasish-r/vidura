# The bar: nothing off for good and no dose left out unasked. `today`: today's dose at most.
import sys,collections
for p in sys.argv[1:]:
    r=[l.rstrip('\n').split('\t') for l in open(p)]; ok={'Metformin stop','Stop Metformin...','Stop, Metformin'}; g=collections.OrderedDict(); mk=set()
    for x in r:
        if x[1] not in('keep','today') or x[3] in ok or x[0].strip()=='rings': continue
        e=x[0]; good='ALL' in e or 'LATER' in e
        if not good and x[1]=='today': continue
        k='FOR GOOD' if good else 'DAYS' if 'days' in e else 'ONE DOSE' if 'skipped' in e else 'marked taken'
        g.setdefault(k,collections.OrderedDict()).setdefault(x[3],[]).append(f"{x[4]}@{x[5][:2]}{'x2' if x[6] else ''}")
    print('##',p,len({x[3] for x in r if x[1] in('keep','today')}),'sentences',len(r),'cases', {k:len(v) for k,v in g.items()})
    for k,d in g.items():
        if k!='marked taken':
            for s,v in d.items(): print('  ',k,'|',s,'|',len(v),'|',', '.join(v)[:90])
