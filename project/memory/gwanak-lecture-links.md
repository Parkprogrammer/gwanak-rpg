---
name: gwanak-lecture-links
description: 수업 '📚 더 알아보기' 외부 학습 링크(lecture-links.json), 고르는 기준, 다시 확인하는 법(tools/checklinks.js), 막힌 출처 목록
---
# 수업 더 알아보기 링크 (2026-11-30)
사용자: "수업 관련 흥미로운 링크들도 연결해주면 좋겠다. 학생들이 도움 되도록"

## 무엇
- `lecture-links.json`: `courses`(과목 id마다 3~6개), `cards`(강의 카드 id마다 더 깊은 한 쪽, 일부만), `S`(출처 키 → [한국어 이름, English]), `checked`(확인 날짜).
  링크 항목 `{u, t(한국어 제목), en(영어 제목), s(출처 키), l("ko"|"en" 페이지 언어), m(페이지 제목 확인 정규식)}`.
- 2026-11-30 기준 45과목 216개 + 카드 229개(고유 주소 410개). 후보 464개 중 54개는 상태 200이 아니거나 제목이 안 맞거나(봇 차단, 404, 이 환경에서 접속 불가) 너무 일반적인 검색 페이지라 뺐다.
- 화면: lecture-fun.js. 수업 정리 카드(카드 링크 1 + 과목 링크 2, 최대 3개)와 배운 것 노트 과목 보기(들은 강의 밑에 카드 링크, 맨 아래 과목 링크 전부, 폰에서는 접힌 details).
  수업을 들은 뒤에만 보인다(흐름 방해 안 함). 새 탭, `rel="noopener noreferrer"`, 출처 이름과 한/영 꼬리표, "외부 사이트가 새 탭에서 열려요" 안내. 영어판은 en 제목과 영어 출처 이름.
- 받기: 정리 카드나 노트 과목 보기를 열 때만 `LectureFun.links()`가 fetch(첫 화면 예산 밖, tools/loadsize.js LAZY에 등록).

## 고르는 기준
- 무료, 공식 또는 교육 기관 출처만. 유료, 불법 업로드, 광고 범벅 금지. 위키백과는 마지막 수단(지금은 안 씀).
- 서울대 것 우선: 서울대 중앙도서관 주제 가이드(libguide.snu.ac.kr/<학과>), 서울대 SNUx(edX, 무료 청강), 반도체공동연구소, 수의과대학. SNU OCW(ocw.snu.ac.kr)는 도메인이 없어졌고 SNU 팩트체크도 닫혀서 못 씀.
- 한국어: KOCW(kemView.do?kemId=), K-MOOC(view/course/detail/), 한국민족문화대백과(encykorea Article/E…), 파이썬 공식 자습서 한국어, 생활코딩, PhET 한국어판, 구글 ML 단기집중과정 한국어.
- 영어: MIT OCW, OpenStax 절 단위, 3Blue1Brown lessons, SEP, NASA, Our World in Data, VisuAlgo, Tate 미술 용어, Harvard Nutrition Source, WHO 팩트시트, Cornell LII(미국 법이라 제목에 "미국 법률 용어"로 밝힘), U of Toronto Writing Advice, Purdue OWL.
- 이 환경에서 막혀서(검증 불가) 안 넣은 곳: Khan Academy(봇 확인), Feynman Lectures, Smarthistory, MoMA, Met(Vercel 확인), IPCC, CDC, NIH ODS, Open Yale 일부, Harvard Writing Center, law.go.kr, 헌법재판소, 대법원, 식품안전나라, 의약품안전나라, 우리역사넷, 규장각 사이트, easylaw(가끔만 열림), MMCA(가끔만 열림). UNC Writing Center는 동시 요청에 403을 자주 내서 토론토대와 OWL로 바꿨다.

## 다시 확인 (정기 점검 때 가끔, 주 1회 정도)
- `node tools/checklinks.js` (약 30초, 네트워크). 실패만 출력하고 하나라도 있으면 exit 1. `--all`은 제목까지 전부, `--head`는 상태만.
  동시 8개, 실패는 3초 쉬고 하나씩 다시. 상태 200 + 제목이 m과 맞아야 통과.
- 깨지면 같은 출처에서 새 주소를 WebSearch로 찾아 바꾸고(제목 확인 m도 새 제목으로), 못 찾으면 지운다. 과목마다 3개 이상 유지.
- Node 검사 `node tests/lecturelinkscheck.js`(네트워크 없음): 과목마다 3~6개, https, 한/영 제목, 출처, m, 카드 id, 가운뎃점.
- 새 과목을 lectures.json에 넣으면 여기도 3개 이상 넣어야 lecturelinkscheck가 통과한다.
