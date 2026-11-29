import urllib.request,time,os,sys
W,S,E,N=126.938,37.4455,126.962,37.472
nx,ny=3,4
UA={'User-Agent':'GwanakCampusSim/0.2 (educational prototype)'}
def get(u,fn):
  if os.path.exists(fn) and os.path.getsize(fn)>1000:return
  for i in range(5):
    try:
      r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=120).read();open(fn,'wb').write(r);print('ok',fn,len(r));return
    except Exception as e:print('retry',fn,e);time.sleep(3*(i+1))
for i in range(nx):
  for j in range(ny):
    w=W+(E-W)*i/nx;e=W+(E-W)*(i+1)/nx;s=S+(N-S)*j/ny;n=S+(N-S)*(j+1)/ny
    get(f'https://api.openstreetmap.org/api/0.6/map?bbox={w:.5f},{s:.5f},{e:.5f},{n:.5f}',f'osm2/t{i}{j}.osm')
get('https://api.openstreetmap.org/api/0.6/relation/11917142/full','osm2/campus.osm')
