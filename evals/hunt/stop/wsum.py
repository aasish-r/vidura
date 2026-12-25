import collections,sys
r=[l.rstrip('\n').split('\t') for l in open(sys.argv[1])]; print('cases',sum(int(x[1]) for x in r if x[0]=='#')); r=[x for x in r if x[0]!='#']; print(collections.Counter(x[0] for x in r))
T=[x for x in r if x[0]=='TOUCHED']
for kind in('FOR GOOD','MOVED','AHEAD','due'):
  g=collections.OrderedDict()
  for x in T:
    k=next(z for z in('FOR GOOD','MOVED','AHEAD','due') if z in x[6])
    if k==kind: g.setdefault((x[4],x[5].split()[0]),[]).append(x)
  print('\n###',kind,sum(map(len,g.values())),'cases',len({k[0] for k in g}),'sentences')
  for (s,d),v in sorted(g.items(),key=lambda a:-len(a[1])): 
    tk=sum(y[3]!='-' for y in v); papa=[y for y in v if "Papa's" in y[6]]; print(' ',len(v),'|',s,'|',d,'| one taken',tk,'| Papa',len(papa),'|',v[0][1],v[0][2],v[0][3],'|',v[0][5],'|',v[0][6],'|',v[0][7][:50])
print('\nnamed, and not at once by its right name:',[(x[1],x[4],x[5],x[7]) for x in r if x[0]=='asks' and x[8] and x[5].startswith('drop') and x[8] in x[5] and 'today' not in x[5]][:12])
