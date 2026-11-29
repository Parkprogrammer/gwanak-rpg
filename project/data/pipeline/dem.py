import math,json,numpy as np,sys
from PIL import Image
z=15;X0,X1,Y0,Y1=27938,27940,12700,12703
mos=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256))
for x in range(X0,X1+1):
  for y in range(Y0,Y1+1):
    a=np.asarray(Image.open(f'dem/{z}_{x}_{y}.png').convert('RGB')).astype(float)
    mos[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
n=2**z
def px(lon,lat):
    fx=(lon+180)/360*n; fy=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
    return (fx-X0)*256,(fy-Y0)*256
def elev(lon,lat):
    x,y=px(lon,lat);x=min(max(x,0),mos.shape[1]-1.001);y=min(max(y,0),mos.shape[0]-1.001);x0=int(x);y0=int(y);dx=x-x0;dy=y-y0
    m=mos;return float(m[y0,x0]*(1-dx)*(1-dy)+m[y0,x0+1]*dx*(1-dy)+m[y0+1,x0]*(1-dx)*dy+m[y0+1,x0+1]*dx*dy)
W,S,E,N=126.940,37.444,126.962,37.472;G=256
grid=[[round(elev(W+(E-W)*i/(G-1),N-(N-S)*j/(G-1)),1) for i in range(G)] for j in range(G)]
out=sys.argv[1]
arr=np.array(grid)
json.dump({'bbox_wsen':[W,S,E,N],'width':G,'height':G,'cell_m_approx':[round((E-W)*88300/(G-1),1),round((N-S)*110940/(G-1),1)],'row_order':'north_to_south','col_order':'west_to_east','units':'m above sea level','min':float(arr.min()),'max':float(arr.max()),'source':'AWS Terrain Tiles (Mapzen terrarium, z15); Korea underlying data ~30m (SRTM-class)','values':grid},open(f'{out}/heightmap.json','w'))
g=((arr-arr.min())/(arr.max()-arr.min())*65535).astype(np.uint16)
Image.fromarray(g).save(f'{out}/heightmap_16bit.png')
print('min',arr.min(),'max',arr.max())
# annotate
for name in ['buildings','highways','pois','areas']:
    p=f'{out}/{name}.geojson';d=json.load(open(p))
    for f in d['features']:
        g_=f['geometry']
        if g_['type']=='Point': c=[g_['coordinates']]
        elif g_['type']=='LineString': c=g_['coordinates']
        elif g_['type']=='Polygon': c=g_['coordinates'][0]
        else: c=g_['coordinates'][0][0]
        es=[elev(*pt) for pt in c]
        if name=='highways':
            f['properties']['elev_profile_m']=[round(e,1) for e in es]
        else:
            f['properties']['base_elev_m']=round(min(es),1)
    json.dump(d,open(p,'w'),ensure_ascii=False)
for nm,ll in [('정문 부근',(126.9505,37.4667)),('중앙도서관 부근',(126.9520,37.4594)),('301동 부근',(126.9525,37.4500))]:
    try: print(nm,round(elev(*ll),1))
    except Exception as e: print(nm,e)
