"""tools/extra_buildings.json 의 건물을 campus.json(b 배열)에 덧붙인다. 같은 동번호(d 또는 al)가 이미 있으면 건너뛴다.
python3 tools/add_extra_buildings.py [campus.json]   (build_campus.py 도 끝에서 merge() 를 부른다)"""
import json,os,sys
HERE=os.path.dirname(os.path.abspath(__file__))
def merge(out,extra_path=os.path.join(HERE,'extra_buildings.json')):
  ex=json.load(open(extra_path,encoding='utf-8'))
  have=set()
  for b in out['b']:
    if b.get('d'):have.add(b['d'])
    for a in b.get('al') or []:have.add(a)
  added=[]
  for e in ex['b']:
    if e['d'] in have:continue
    b={k:v for k,v in e.items() if not k.startswith('_')}
    if 'c' not in b:  # A surveyed collision outline may have a pre-existing game entrance anchor.
      p=b['p'];b['c']=[round(sum(q[0] for q in p)/len(p),1),round(sum(q[1] for q in p)/len(p),1)]
    b={k:b.get(k) for k in ['n','d','al','en','fl','h','hs','p','c','k','in','mat','col','rcol']}
    out['b'].append(b);added.append(b['d'])
  return added
if __name__=='__main__':
  fn=sys.argv[1] if len(sys.argv)>1 else 'campus.json'
  c=json.load(open(fn,encoding='utf-8'))
  a=merge(c)
  DROP={'위험물저장고'}  # 위치가 실제와 맞지 않아 뺀 건물
  c['b']=[b for b in c['b'] if b.get('n') not in DROP]
  json.dump(c,open(fn,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
  print('added',a)
