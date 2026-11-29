import json,math,sys,re,numpy as np
sys.path.insert(0,'tools')
from legend import LEG
work=sys.argv[1]
lab=[l for l in json.load(open('pdf/labels.json')) if l[3]<4.6 and l[3]>4.0]
lab=[(t.lstrip('0') or '0',x,y) for t,x,y,s in lab]
B=json.load(open(f'{work}/buildings.geojson'))
fs=[f for f in B['features'] if f['properties'].get('in_campus') or f['properties'].get('building') in('university','dormitory')]
lat0=37.462;mx=111320*math.cos(math.radians(lat0));my=110540
def ring(f):
    g=f['geometry'];return g['coordinates'][0] if g['type']=='Polygon' else g['coordinates'][0][0]
def cen(f):
    r=ring(f);return np.mean([p[0] for p in r]),np.mean([p[1] for p in r])
def m(lon,lat): return ((lon-126.95)*mx,(lat-lat0)*my)
# unique legend names
from collections import defaultdict
byname=defaultdict(list)
for k,(z,n) in LEG.items(): byname[n].append(k)
ctrl=[]
labd=defaultdict(list)
for t,x,y in lab: labd[t].append((x,y))
for f in fs:
    p=f['properties'];n=p.get('name','')
    k=None
    mm=re.search(r'(\d+(?:-\d+)?)동',n)
    if mm: k=mm.group(1)
    else:
        nn=re.sub(r'\s','',n)
        for ln,ks in byname.items():
            if len(ks)==1 and re.sub(r'\s','',ln)==nn: k=ks[0]
    if k and len(labd.get(k,[]))==1:
        ctrl.append((k,labd[k][0],m(*cen(f)),n))
print('ctrl',len(ctrl))
def feats(x,y): return np.array([1,x,y,x*x,x*y,y*y])
X=np.array([feats(*c[1]) for c in ctrl]);Y=np.array([c[2] for c in ctrl])
keep=np.ones(len(ctrl),bool)
for it in range(5):
    A,_,_,_=np.linalg.lstsq(X[keep],Y[keep],rcond=None)
    res=np.linalg.norm(X@A-Y,axis=1)
    thr=max(60,3*np.median(res[keep]))
    keep=res<thr
print('kept',keep.sum(),'median resid m',round(float(np.median(res[keep])),1),'max',round(float(res[keep].max()),1))
for c,r,k in zip(ctrl,res,keep):
    if not k: print('outlier',c[0],c[3],round(r))
# polygons in metric
P=[(f,[m(*pt) for pt in ring(f)]) for f in fs]
def pip(x,y,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        xi,yi=r[i];xj,yj=r[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: c=not c
        j=i
    return c
def dseg(px,py,r):
    best=1e9
    for i in range(len(r)-1):
        (x1,y1),(x2,y2)=r[i],r[i+1];dx,dy=x2-x1,y2-y1;L=dx*dx+dy*dy
        t=0 if L==0 else max(0,min(1,((px-x1)*dx+(py-y1)*dy)/L))
        best=min(best,math.hypot(px-x1-t*dx,py-y1-t*dy))
    return best
cands=[]
for t,x,y in lab:
    px,py=feats(x,y)@A
    for i,(f,r) in enumerate(P):
        d=0 if pip(px,py,r) else dseg(px,py,r)
        if d<70: cands.append((d,t,i))
cands.sort()
used_b={};used_l=set()
for i,(f,r) in enumerate(P):
    k=f['properties'].get('dong')
    if k and k in labd and k not in used_l:
        used_b[i]=(k,-1.0);used_l.add(k)
for d,t,i in cands:
    if t in used_l or i in used_b: continue
    used_b[i]=(t,d);used_l.add(t)
for f in B['features']:
    for k in ['snu_no','snu_zone','snu_name','snu_match_m','snu_match']: f['properties'].pop(k,None)
for i,(t,d) in used_b.items():
    p=P[i][0]['properties'];z,n=LEG.get(t,(None,None))
    p['snu_no']=t;p['snu_match_m']=round(d,1)
    if z: p['snu_zone']=z;p['snu_name']=n
    p['snu_match']='osm_name' if d<0 else ('high' if d==0 else ('medium' if d<30 else 'low'))
    if d<0: p['snu_match_m']=0.0
    if 'dong' in p and p['dong']!=t: p['snu_match']='conflict_with_osm_name'
json.dump(B,open(f'{work}/buildings.geojson','w'),ensure_ascii=False)
import collections
print('labels',len(set(t for t,_,_ in lab)),'matched',len(used_l),collections.Counter(P[i][0]['properties']['snu_match'] for i in used_b))
print('unmatched labels',sorted(set(t for t,_,_ in lab)-used_l))
print('campus buildings without number',sum(1 for f,_ in P if 'snu_no' not in f['properties'] and f['properties'].get('in_campus')))
json.dump({'ctrl':[(c[0],c[3]) for c in ctrl],'resid_median_m':float(np.median(res[keep]))},open('pdf/fit.json','w'),ensure_ascii=False)
