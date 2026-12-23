import collections,sys
def load(p): return [l.rstrip('\n').split('\t') for l in open(p)]
r=load('out.tsv'); print(len(r), collections.Counter(x[0].split()[-1].split(':')[-1] for x in r if x[1]=='keep' and x[0].strip()!='rings'))
g=collections.OrderedDict()
for x in r:
    if x[1]!='keep' or x[0].strip()=='rings': continue
    k='SKIPPED' if 'skipped' in x[0] or 'dropped' in x[0] or 'left' in x[0].lower() else ('GONE' if 'gone' in x[0] or 'ALL' in x[0] or 'LATER' in x[0] else 'MARKED')
    g.setdefault(k,collections.OrderedDict()).setdefault((x[2],x[3]),[]).append(f"{x[4]}@{x[5][:2]}{'x2' if x[6] else ''}={x[0]}")
for k,d in g.items():
    print('\n###',k,len(d))
    for (l,s),v in d.items(): print(l,'|',s,'|',len(v),'|',' ; '.join(v)[:120])
