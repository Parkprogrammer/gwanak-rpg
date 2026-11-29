import json,shutil,os,sys
G=json.load(open('out/_gen.json'))
DST=sys.argv[1]
os.makedirs(DST,exist_ok=True)
MAP={"60":"60","62":"62","62-1":"62-1","103":"103","54":"54","70":"70","84":"84","151":"151","900":"gwanaksa","901":"gwanaksa","905":"gwanaksa"}
NAMES={"60":"행정관","62":"중앙도서관 본관","62-1":"관정관","103":"규장각한국학연구원","54":"음악대학","70":"박물관","84":"근대법학교육100주년기념관","151":"서울대학교미술관(MoA)","900":"관악사 900동","901":"관악사 901동","905":"관악사 905동"}
out={"_format":{"desc":"외벽 텍스처 한 장 = 가로 tileWidthM(m) x 세로 floorsPerTile개 층(층고 floorM). 위가 위층(이미지 맨 위 = 위층 꼭대기). 가로, 세로 이음매 없이 반복. AO, 빗물 자국, 얼룩이 구워져 있음.",
 "windows":"창 사각형 [x0,y0,x1,y1] = 타일 안 비율(왼쪽 위 0,0). 밤 창문 불빛, 유리 반사 마스크용. 1층(출입층)은 건물 스레드의 recess/출입구가 맡는다.",
 "normal":"OpenGL 방식(+Y 위) 노멀맵, 알베도의 절반 해상도","status":"확인 = 재사용 가능한 사진 또는 문헌으로 재료, 패턴 확인. 추정 항목은 넣지 않음",
 "roof":"flat | hip(전통 모임지붕) — 형태는 건물 스레드 판단","generator":"tools/facades/gen.py (python3 gen.py OUT PHOTODIR)"}}
for d,k in MAP.items():
    g=G[k]
    for suf in ('.jpg','_n.jpg'): shutil.copy(f'out/{k}{suf}',f'{DST}/{k}{suf}')
    e={"name":NAMES[d],"file":f"tex/facades/{k}.jpg","normal":f"tex/facades/{k}_n.jpg","floorsPerTile":2,"tileWidthM":12,"floorM":3.8,
       "px":g["px"],"wallColor":g["wall"],"roof":g["roof"],"glass":g["glass"]}
    if g.get("floors"): e["floors"]=g["floors"]
    e.update({"windows":g["windows"],"status":g["status"],"note":g["note"],"src":g["src"],"license":g["license"]})
    if k=="gwanaksa": e["shared"]="관악사 단지 공용(사진으로 확인된 900, 901, 905동만 등록)"
    out[d]=e
json.dump(out,open(f'{DST}/facades.json','w'),ensure_ascii=False,indent=1)
print(len(out)-1,'entries')
