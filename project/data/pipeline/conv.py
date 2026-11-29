import sys,glob,json,xml.etree.ElementTree as ET,os
src,out=sys.argv[1],sys.argv[2]
nodes={};ways={};rels={}
for f in sorted(glob.glob(src+'/t*.osm')):
    for el in ET.parse(f).getroot():
        t={x.get('k'):x.get('v') for x in el.findall('tag')}
        i=int(el.get('id')) if el.get('id') else None
        if el.tag=='node': nodes[i]=(float(el.get('lon')),float(el.get('lat')),t)
        elif el.tag=='way': ways[i]=([int(n.get('ref')) for n in el.findall('nd')],t)
        elif el.tag=='relation': rels[i]=([(m.get('type'),int(m.get('ref')),m.get('role')) for m in el.findall('member')],t)
def coords(nds): return [[round(nodes[n][0],7),round(nodes[n][1],7)] for n in nds if n in nodes]
def join(segs):
    segs=[s[:] for s in segs if len(s)>1];rings=[]
    while segs:
        r=segs.pop(0)
        while r[0]!=r[-1]:
            for k,s in enumerate(segs):
                if s[0]==r[-1]: r+=s[1:];break
                if s[-1]==r[-1]: r+=s[::-1][1:];break
            else: break
            segs.pop(k)
        if r[0]==r[-1] and len(r)>=4: rings.append(r)
    return rings
BK=['name','name:en','ref','building','building:levels','height','min_height','roof:levels','amenity','addr:housenumber','alt_name','official_name','operator']
def props(t,keys): return {k:t[k] for k in keys if k in t}
B=[];H=[];A=[];campus=[]
AREA_KEYS=('amenity','leisure','landuse','natural','park','parking','sport','shop','tourism','cuisine','name','name:en','operator')
for wid,(nds,t) in ways.items():
    c=coords(nds)
    if len(c)<2: continue
    closed=nds[0]==nds[-1] and len(c)>=4
    if 'building' in t and closed:
        B.append({'type':'Feature','id':f'way/{wid}','properties':props(t,BK),'geometry':{'type':'Polygon','coordinates':[c]}})
    elif 'highway' in t and t.get('area')!='yes':
        p=props(t,['highway','name','name:en','footway','surface','incline','lanes','oneway','access','service','bus','step_count','tunnel','bridge','layer'])
        H.append({'type':'Feature','id':f'way/{wid}','properties':p,'geometry':{'type':'LineString','coordinates':c}})
    elif closed and any(k in t for k in ('amenity','leisure','landuse','natural')):
        A.append({'type':'Feature','id':f'way/{wid}','properties':props(t,AREA_KEYS),'geometry':{'type':'Polygon','coordinates':[c]}})
    if t.get('amenity')=='university' and closed: campus.append({'type':'Feature','id':f'way/{wid}','properties':props(t,['name','name:en','amenity','operator']),'geometry':{'type':'Polygon','coordinates':[c]}})
for rid,(mem,t) in rels.items():
    if t.get('type')!='multipolygon' and t.get('amenity')!='university': continue
    outer=[coords(ways[r][0]) for ty,r,role in mem if ty=='way' and r in ways and role in('outer','')]
    inner=[coords(ways[r][0]) for ty,r,role in mem if ty=='way' and r in ways and role=='inner']
    ro=join(outer); ri=join(inner)
    if not ro: continue
    geom={'type':'MultiPolygon','coordinates':[[r]+ri for r in ro]} if len(ro)>1 else {'type':'Polygon','coordinates':ro+ri}
    if 'building' in t: B.append({'type':'Feature','id':f'relation/{rid}','properties':props(t,BK),'geometry':geom})
    elif t.get('amenity')=='university': campus.append({'type':'Feature','id':f'relation/{rid}','properties':props(t,['name','name:en','amenity','operator']),'geometry':geom})
    elif any(k in t for k in ('amenity','leisure','landuse','natural')): A.append({'type':'Feature','id':f'relation/{rid}','properties':props(t,AREA_KEYS),'geometry':geom})
P=[]
for nid,(x,y,t) in nodes.items():
    if any(k in t for k in ('amenity','shop','tourism','leisure','public_transport','highway')) and t:
        if t.get('highway') in (None,'bus_stop','crossing','traffic_signals','street_lamp') or 'amenity' in t:
            if 'highway' in t and t['highway'] in('crossing','traffic_signals','street_lamp') and 'amenity' not in t: continue
            P.append({'type':'Feature','id':f'node/{nid}','properties':{k:v for k,v in t.items() if k in('name','name:en','amenity','shop','tourism','leisure','highway','public_transport','cuisine','opening_hours','operator','route_ref')},'geometry':{'type':'Point','coordinates':[x,y]}})
os.makedirs(out,exist_ok=True)
def save(n,fs):
    json.dump({'type':'FeatureCollection','features':fs},open(f'{out}/{n}.geojson','w'),ensure_ascii=False)
save('buildings',B);save('highways',H);save('areas',A);save('pois',P);save('campus',campus)
print(len(B),len(H),len(A),len(P),len(campus))
