import json,re,sys
out=sys.argv[1]
camp=[f for f in json.load(open(f'{out}/campus.geojson'))['features'] if f['id']=='relation/11917142'][0]
polys=camp['geometry']['coordinates'] if camp['geometry']['type']=='MultiPolygon' else [camp['geometry']['coordinates']]
def pip(x,y,ring):
    c=False;j=len(ring)-1
    for i in range(len(ring)):
        xi,yi=ring[i];xj,yj=ring[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: c=not c
        j=i
    return c
def incamp(x,y): return any(pip(x,y,p[0]) for p in polys)
def cen(g):
    r=g['coordinates'][0] if g['type']=='Polygon' else g['coordinates'][0][0]
    return sum(p[0] for p in r)/len(r),sum(p[1] for p in r)/len(r)
B=json.load(open(f'{out}/buildings.geojson'))
for f in B['features']:
    p=f['properties'];x,y=cen(f['geometry'])
    m=re.search(r'(\d+(?:-\d+)?)동',p.get('name','')+' '+p.get('ref',''))
    if not m: m=re.fullmatch(r'(\d{2,3}(?:-\d)?)[A-Z]?',p.get('name','').strip())
    if m: p['dong']=m.group(1)
    p['in_campus']=incamp(x,y)
    h=None
    try: h=float(p['height'])
    except: pass
    if h is None and 'building:levels' in p:
        try: h=float(p['building:levels'])*3.5
        except: pass
    p['est_height_m']=round(h if h else (14.0 if p.get('building') in('university','school') else 9.0),1)
    p['height_source']='height' if 'height' in p else ('levels' if 'building:levels' in p else 'default')
json.dump(B,open(f'{out}/buildings.geojson','w'),ensure_ascii=False)
for n in['highways','areas','pois']:
    d=json.load(open(f'{out}/{n}.geojson'))
    for f in d['features']:
        g=f['geometry'];x,y=(g['coordinates'] if g['type']=='Point' else (g['coordinates'][0] if g['type']=='LineString' else cen(g)))
        f['properties']['in_campus']=incamp(x,y)
    json.dump(d,open(f'{out}/{n}.geojson','w'),ensure_ascii=False)
