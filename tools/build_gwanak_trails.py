"""Build walking routes from shared OSM nodes, guided by two recorded KTC tracks."""
import argparse
from collections import defaultdict
import gzip
import heapq
import itertools
import json
import math
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
TERRAIN = ROOT / 'terrain'
SOURCES = TERRAIN / 'trail-sources'
API = 'https://api.openstreetmap.org/api/0.6/map?bbox='
GPX_URL = 'https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000002504862&fileDetailSn=1'
SCALE_X = 111320 * math.cos(math.radians(37.462))
OSM_POIS = {
    9776585978: 'subway_entrance', 14426807020: 'guidepost', 10605502510: 'camp_site',
    11560054587: 'bus_stop', 13312348741: 'spring', 7570474158: 'peak',
    442878166: 'peak', 3445797247: 'place_of_worship', 3621104593: 'place_of_worship',
    10605473000: 'summer_camp', 10216116829: 'shelter', 442877585: 'peak',
    7570474152: 'flagpole', 442878126: 'rock',
}
SURVEY_POIS = {
    2: {'엄지바위': 'rock', '다람쥐 바위': 'rock', '주먹바위': 'rock'},
    3: {'제4야영장': 'rest_area', '관악산 호수공원': 'park', '계곡 벤치': 'bench', '나무계단 중간 벤치': 'bench', '인공폭포': 'waterfall',
        '무명폭포': 'waterfall', '관악산공원 입구': 'trailhead'},
}
# Capture the campus-facing slopes and the Yeonjudae crest. The indentation follows
# the developed campus edge; campus.json already has the streets on its other side.
OUTLINE = [(126.935,37.465),(126.944,37.469),(126.947,37.4694),(126.949,37.4678),
           (126.9488,37.463),(126.950,37.454),(126.9507,37.4500),(126.9543,37.4505),
           (126.9571,37.4558),(126.9615,37.4585),(126.969,37.4585),(126.971,37.4435),
           (126.967,37.437),(126.952,37.436),(126.935,37.44)]
WALK = {'path','footway','steps','track','bridleway','via_ferrata','pedestrian','service'}
ATTRS = ('name','surface','bridge','width','incline','handrail','handrail:left','handrail:right',
         'step_count','sac_scale','trail_visibility','smoothness','material','layer','footway')
# Wood was recorded at these OSM vertices' immediate vicinity in KTC GPX 3.
WOOD_SURVEYS = {37751594:10773490004, 1134613847:13312348757, 1134613849:10577432215}
STREAM_SEED = 548790283  # Dorimcheon, immediately upstream of the covered section at the park entrance.


def tags(elem):
    return {t.get('k'): t.get('v') for t in elem.findall('tag')}


def inside(point):
    x,y = point
    odd = False
    for (ax,ay),(bx,by) in zip(OUTLINE, OUTLINE[1:]+OUTLINE[:1]):
        if (ay > y) != (by > y) and x < ax+(y-ay)*(bx-ax)/(by-ay):
            odd = not odd
    return odd


def projected(point):
    x,y = point
    return (round((x-126.951)*SCALE_X,1), round((37.462-y)*110574,1))


def lonlat(elem):
    return float(elem.get('lon')), float(elem.get('lat'))


def fetch(url, file):
    if not file.exists():
        req = urllib.request.Request(url, headers={'User-Agent':'GwanakCampusSim/1.0 (yj-yu/gwanak-rpg)'})
        with urllib.request.urlopen(req, timeout=120) as res:
            data = res.read()
        file.write_bytes(data)
    return file


def eligible(t):
    return (t.get('highway') in WALK and t.get('area') != 'yes' and t.get('indoor') != 'yes'
            and t.get('foot') not in ('no','private')
            and (t.get('access') not in ('no','private') or t.get('foot') in ('yes','designated','permissive'))
            and t.get('tunnel','no') == 'no')


def refresh(cache):
    cache.mkdir(parents=True, exist_ok=True)
    SOURCES.mkdir(exist_ok=True)
    nodes, ways = {}, {}
    for i,j in itertools.product(range(4), repeat=2):
        box = ','.join(f'{a:.3f}' for a in (126.928+i*.012,37.425+j*.012,126.940+i*.012,37.437+j*.012))
        root = ET.parse(fetch(API+box, cache/f'bbox-{box}.osm')).getroot()
        for n in root.findall('node'):
            nodes[int(n.get('id'))] = n
        for w in root.findall('way'):
            ways[int(w.get('id'))] = w
    osm = ET.Element('osm', version='0.6', attribution='© OpenStreetMap contributors', license='ODbL-1.0')
    keep = set(OSM_POIS)
    kept_ways = []
    for i,w in sorted(ways.items()):
        t = tags(w)
        if not (eligible(t) or t.get('waterway') == 'stream'):
            continue
        refs = [int(el.get('ref')) for el in w.findall('nd')]
        if not any(inside(lonlat(nodes[k])) for k in refs):
            continue
        keep.update(refs)
        kept_ways.append(w)
    for n in [nodes[k] for k in sorted(keep)] + kept_ways:
        # IDs, mapping versions and tags suffice for reproduction; omit mapper account metadata.
        osm.append(ET.Element(n.tag, {k:v for k,v in n.attrib.items() if k in ('id','lon','lat','version')}))
        osm[-1].extend(n)
    (SOURCES/'gwanak.osm.gz').write_bytes(gzip.compress(ET.tostring(osm,encoding='utf-8'),mtime=0))
    with zipfile.ZipFile(fetch(GPX_URL, cache/'100.zip')) as z:
        for info in z.infolist():
            name = info.filename if info.flag_bits & 0x800 else info.filename.encode('cp437').decode('cp949')
            for num in (2,3):
                if name.endswith(f'/관악산/관악산_{num:010}.gpx'):
                    (SOURCES/f'ktc-gwanak-{num}.gpx.gz').write_bytes(gzip.compress(z.read(info),mtime=0))


def shortest(graph, start, end, survey):
    # Match the corridor of the government field recording, preserving OSM topology.
    # A penalty discourages short cuts onto a parallel ridge or the other streambank.
    def cost(a,b):
        mx,mz = (a[0]+b[0])/2, (a[1]+b[1])/2
        nearby = survey.get((int(mx//100),int(mz//100)),[])
        distance = min((math.hypot(mx-x,mz-z) for x,z in nearby), default=120)
        return math.dist(a,b) * (1 + (min(distance,120)/30)**2)
    q, distances, prev = [(0,start)], {start:0}, {}
    while q:
        d,k = heapq.heappop(q)
        if k == end:
            out = [k]
            while k != start:
                k = prev[k]
                out.append(k)
            return out[::-1]
        if d != distances[k]:
            continue
        for dest, a, b in graph[k]:
            value = d+cost(a,b)
            if value < distances.get(dest,math.inf):
                distances[dest], prev[dest] = value, k
                heapq.heappush(q,(value,dest))
    raise ValueError(f'Disconnected OSM nodes {start} and {end}')


def build():
    osm = ET.fromstring(gzip.decompress((SOURCES/'gwanak.osm.gz').read_bytes()))
    nodes = {int(n.get('id')):n for n in osm.findall('node')}
    coords = {i:projected(lonlat(n)) for i,n in nodes.items()}
    in_bounds = {i for i,n in nodes.items() if inside(lonlat(n))}
    graphs, recordings, fixes = defaultdict(list), {}, []
    for num in (2,3):
        gpx = ET.fromstring(gzip.decompress((SOURCES/f'ktc-gwanak-{num}.gpx.gz').read_bytes()))
        grid = defaultdict(list)
        for point in gpx.findall('.//{*}trkpt'):
            x,z = projected(lonlat(point))
            for di,dj in itertools.product((-1,0,1),repeat=2):
                grid[int(x//100)+di,int(z//100)+dj].append((x,z))
        recordings[num] = grid
        for index,w in enumerate(gpx.findall('{*}wpt')):
            name = w.findtext('{*}name')
            if name in SURVEY_POIS[num]:
                key = f'ktc-{num}-{index}'
                coords[key] = projected(lonlat(w))
                display = '제4야영장 쉼터' if name == '제4야영장' else name
                fixes.append({'id':key,'node':key,'name':display,'type':SURVEY_POIS[num][name]})
        if num == 2:
            start = gpx.find('.//{*}trkpt')
            key = 'ktc-2-start'
            coords[key] = projected(lonlat(start))
            fixes.append({'id':key,'node':key,'name':'서울대 건설환경종합연구소 들머리','type':'trailhead'})
    segments, streams = [], {}
    for w in osm.findall('way'):
        i, t = int(w.get('id')), tags(w)
        refs = [int(n.get('ref')) for n in w.findall('nd')]
        if t.get('waterway') == 'stream' and t.get('tunnel','no') == 'no' and t.get('covered','no') == 'no':
            streams[i] = (refs,t)
        if not eligible(t):
            continue
        for valid,part in itertools.groupby(refs, key=in_bounds.__contains__):
            line = list(part)
            if not valid or len(line)<2:
                continue
            segments.append((i,t,line,refs))
            for a,b in zip(line,line[1:]):
                graphs[a].append((b,coords[a],coords[b]))
                graphs[b].append((a,coords[b],coords[a]))
    # Checkpoints are OSM vertices on the verified trail, not POIs copied onto a path.
    station, lake, camp, lab, fork = 13204980169,7633700840,6086594537,14056168720,10577434745
    summit, spring, flag, stairs = 12310910377,10773496181,10577435000,442789097
    descriptors = [
        ('park','관악산공원 산책로',[(3,station,lake),(3,lake,camp)]),
        ('link','제4야영장–서울대 들머리',[(3,camp,lab)]),
        ('valley','서울대공대계곡길',[(2,lab,10773496218),(3,10773496218,fork),
                               (3,fork,spring),(3,spring,stairs),(3,stairs,summit)]),
        ('ridge','자운암능선',[(2,lab,10773496218),(2,10773496218,flag),(2,flag,summit)]),
    ]
    routes, route_edges = [], set()
    for rid,name,legs in descriptors:
        line = [legs[0][1]]
        for num,a,b in legs:
            line.extend(shortest(graphs,a,b,recordings[num])[1:])
        route_edges.update((min(a,b),max(a,b)) for a,b in zip(line,line[1:]))
        routes.append({'id':rid,'name':name,'p':line,'length':round(sum(
            math.dist(coords[a],coords[b]) for a,b in zip(line,line[1:])))})
    campus = json.loads((ROOT/'campus.json').read_text())
    campus_by_points = {(r['t'], tuple(map(tuple,r['p']))):j for j,r in enumerate(campus['r'])}
    ways = []
    for i,t,line,refs in segments:
        required = any((min(a,b),max(a,b)) in route_edges for a,b in zip(line,line[1:]))
        if not required and (t['highway'] in ('service','pedestrian') or t.get('footway') in ('sidewalk','crossing')):
            continue
        w = {'id':i,'type':t['highway'],'p':line, **{k:t[k] for k in ATTRS if k in t}}
        road = campus_by_points.get((t['highway'],tuple(coords[n] for n in refs)))
        if road is not None:
            w['campusRoad'] = road
            if line != refs:
                w['partial'] = True
        if WOOD_SURVEYS.get(i) in line:
            w.update(surveySurface='wood', surveySurfaceNode=WOOD_SURVEYS[i])
        ways.append(w)
    # Trace only the open surface-flow component of Dorimcheon. No lines through
    # culverts and no inferred connections from spatially close channel endpoints.
    shared = set(streams[STREAM_SEED][0])
    selected = {STREAM_SEED}
    while True:
        more = {i for i,(line,t) in streams.items() if i not in selected and shared.intersection(line)}
        if not more:
            break
        for i in more:
            shared.update(streams[i][0])
        selected.update(more)
    water = []
    for i in sorted(selected):
        refs,t = streams[i]
        for valid,part in itertools.groupby(refs,key=in_bounds.__contains__):
            line = list(part)
            if valid and len(line)>1:
                rec = {'id':i,'p':[coords[n] for n in line]}
                rec.update({k:t[k] for k in ('name','intermittent') if k in t})
                if t.get('width','').replace('.','',1).isdigit():
                    rec['width'] = float(t['width'])
                water.append(rec)
    places = []
    for i,kind in OSM_POIS.items():
        t = tags(nodes[i])
        places.append({'id':i,'name':t.get('name',t.get('description')),'type':kind,'node':i})
    places.extend(fixes)
    # Number nodes in trail order. Neighbours then have short coordinate
    # deltas and most path indices advance by one in the initial download.
    ordered = dict.fromkeys(n for w in ways for n in w['p'])
    for place in places:
        ordered[place['node']] = None
    ids = list(ordered)
    ix = {n:i for i,n in enumerate(ids)}
    for w in ways+routes:
        w['p'] = [ix[n] for n in w['p']]
        if 'surveySurfaceNode' in w:
            w['surveySurfaceNode'] = ix[w['surveySurfaceNode']]
    for p in places:
        p['node'] = ix[p['node']]
    edges = {tuple(sorted((a,b))) for w in ways for a,b in zip(w['p'],w['p'][1:])}
    if any(tuple(sorted((a,b))) not in edges for r in routes for a,b in zip(r['p'],r['p'][1:])):
        raise ValueError('An itinerary contains an edge outside the published trail network')
    for r in routes:
        if len(r['p']) != len(set(r['p'])):
            raise ValueError(f"Unexpected loop in {r['id']}")
    if len(water)<3 or not all(p['name'] for p in places):
        raise ValueError('Incomplete mountain streams or trail landmarks')
    # Source points already have decimetre precision. Store successive differences
    # as integers so nearby points compress well without changing node indices.
    node_deltas_dm = []
    last_x = last_z = 0
    for n in ids:
        x, z = (round(value * 10) for value in coords[n])
        node_deltas_dm.extend((x - last_x, z - last_z))
        last_x, last_z = x, z
    for path in ways + routes:
        indices = path.pop('p')
        path['nodeSteps'] = [indices[0]] + [b - a for a, b in zip(indices, indices[1:])]
    out = {'attribution':'© OpenStreetMap contributors, ODbL 1.0; 한국등산·트레킹지원센터 (2022)',
           'nodeDeltasDm':node_deltas_dm, 'ways':ways,'routes':routes,'places':places,'streams':water}
    (TERRAIN/'gwanak-trails.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
    print(len(ids), 'vertices,',len(ways),'ways,',len(water),'open stream lines;',[(r['id'],r['length']) for r in routes])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh',metavar='CACHE',type=Path,help='get current OSM tiles and the source GPX archives')
    args = parser.parse_args()
    if args.refresh:
        refresh(args.refresh)
    build()
