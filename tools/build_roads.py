"""roads.js 에 넣을 OSM 도로 태그 표를 만든다 (lanes, oneway, footway=sidewalk/crossing, service).
campus.json 의 D.r 순서(index)에 맞춰 첫 점 좌표로 짝을 짓고, roads.js 의 /*TAGS*/"..."/*END*/ 사이를 바꾼다.
사용: python3 tools/build_roads.py   (원본: project/data/osm/highways.geojson, © OpenStreetMap contributors ODbL)"""
import json,math,re,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LON0,LAT0=126.951,37.462
KX=111320*math.cos(math.radians(LAT0));KY=110574
def P(lon,lat):return (round((lon-LON0)*KX,1),round(-(lat-LAT0)*KY,1))
g=json.load(open(os.path.join(ROOT,'project/data/osm/highways.geojson')))['features']
D=json.load(open(os.path.join(ROOT,'campus.json')))
idx={}
for i,r in enumerate(D['r']):idx.setdefault((tuple(r['p'][0]),tuple(r['p'][-1])),[]).append(i)
out=[];used=set()
for f in g:
  if f['geometry']['type']!='LineString':continue
  p=f['properties'];c=f['geometry']['coordinates']
  k=(P(*c[0]),P(*c[-1]))
  cand=[i for i in idx.get(k,[]) if i not in used]
  if not cand:continue
  i=cand[0]
  ln=p.get('lanes') or ''
  try:ln=str(int(float(ln.split(';')[0])))
  except:ln=''
  ow={'yes':'1','-1':'-1','no':'0'}.get(p.get('oneway'),'')
  fl=''
  if p.get('footway')=='sidewalk':fl+='s'
  if p.get('footway')=='crossing':fl+='c'
  if p.get('service')=='parking_aisle':fl+='p'
  if p.get('service')=='driveway':fl+='d'
  if p.get('bridge')=='yes':fl+='b'
  if not(ln or ow or fl):continue
  used.add(i);out.append(f"{i},{ln},{ow},{fl}")
s=';'.join(out)
js=open(os.path.join(ROOT,'roads.js')).read()
js2=re.sub(r'/\*TAGS\*/".*?"/\*END\*/','/*TAGS*/"'+s+'"/*END*/',js,flags=re.S)
open(os.path.join(ROOT,'roads.js'),'w').write(js2)
print(len(out),'entries',len(s),'chars')
