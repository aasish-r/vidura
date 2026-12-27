import sys
S=sys.argv[1]
def rd(f):
    d=[]
    for b in open(f).read().strip().split('\n\n'):
        l=b.split('\n'); d.append((l[0],[x.strip() for x in l[1:]]))
    return d
a,b=rd(S+'/all.base'),rd(S+'/all.new'); print(len(a),len(b), 'same order',[x[0] for x in a]==[x[0] for x in b])
inp=open(S+'/all/paa').read().split('\n'); inp=[x for x in inp if x]+[x for x in open(S+'/all/pab').read().split('\n') if x]
n=0; out=[]
for (k,x),(k2,y),i in zip(a,b,inp):
    if x!=y:
        n+=1; f=lambda z:'\n      '.join(q[:170] for q in z if not q.startswith('='))
        out.append(('M ' if ' ## ' in i else 'P ')+k+'\n  OLD '+f(x)+'\n  NEW '+f(y))
print('differ',n); open(S+'/all.diff','w').write('\n\n'.join(out))
