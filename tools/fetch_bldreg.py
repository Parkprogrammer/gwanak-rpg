#!/usr/bin/env python3
"""건축물대장 표제부(건축HUB, 공공데이터포털 데이터셋 15134735)로 서울대 관악캠퍼스 건물의 지상 층수, 높이를 받는다.

준비: data.go.kr 회원가입 → '국토교통부_건축HUB_건축물대장정보 서비스' 활용신청(자동 승인) → 일반 인증키(Decoding)를
      환경변수 DATA_GO_KR_KEY 에 넣는다. 셸에서 apis.data.go.kr 접속이 되어야 한다(이 환경은 됨).
대상 필지: 서울 관악구(시군구 11620) 신림동(법정동 10200) 산(platGbCd=1) 56-1 (관악로 1). 다른 필지 건물은 --bun/--ji 로.
결과: project/data/bldreg/title.json (원문) 과 표준출력 표(동명칭, 지상/지하 층수, 높이 m, 주용도).
      buildings.js 의 FLOORS 표에 [층수,"건축물대장 표제부 YYYY-MM"] 로 옮기면 게임 높이가 바뀐다(동명칭↔동 번호는 사람이 확인).
사용: DATA_GO_KR_KEY=... python3 tools/fetch_bldreg.py [--bun 0056 --ji 0001]
"""
import json, os, sys, urllib.parse, urllib.request, argparse, pathlib

ap = argparse.ArgumentParser()
ap.add_argument("--sigungu", default="11620")
ap.add_argument("--bjdong", default="10200")
ap.add_argument("--plat", default="1", help="0 대지, 1 산")
ap.add_argument("--bun", default="0056")
ap.add_argument("--ji", default="0001")
a = ap.parse_args()
key = os.environ.get("DATA_GO_KR_KEY")
if not key:
    sys.exit("DATA_GO_KR_KEY 환경변수가 필요합니다 (data.go.kr 일반 인증키, Decoding)")
URL = "https://apis.data.go.kr/1613000/BldRgstHubService/getBrTitleInfo"
items, page = [], 1
while True:
    q = urllib.parse.urlencode({"serviceKey": key, "sigunguCd": a.sigungu, "bjdongCd": a.bjdong, "platGbCd": a.plat,
                                "bun": a.bun, "ji": a.ji, "numOfRows": 100, "pageNo": page, "_type": "json"})
    with urllib.request.urlopen(URL + "?" + q, timeout=60) as r:
        d = json.load(r)
    body = d.get("response", {}).get("body", {})
    it = (body.get("items") or {}).get("item") or []
    if isinstance(it, dict):
        it = [it]
    items += it
    total = int(body.get("totalCount") or 0)
    if page * 100 >= total or not it:
        break
    page += 1
out = pathlib.Path(__file__).resolve().parent.parent / "project/data/bldreg"
out.mkdir(parents=True, exist_ok=True)
(out / "title.json").write_text(json.dumps(items, ensure_ascii=False, indent=1))
print(f"{len(items)} 건 → {out/'title.json'}")
for x in sorted(items, key=lambda x: str(x.get("dongNm"))):
    print(f"{x.get('dongNm','')}\t지상 {x.get('grndFlrCnt')}\t지하 {x.get('ugrndFlrCnt')}\t높이 {x.get('heit')}\t{x.get('mainPurpsCdNm','')}\t{x.get('bldNm','')}")
