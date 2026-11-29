---
name: gwanak-brag
description: 자랑거리 brag*.js(업적 엔진, 프로필 카드, 진열장, 희귀 칭호와 오라, 극악 수집, 읽을거리) 구조, 다른 모듈과 잇는 곳, 콘텐츠 규칙
metadata:
  type: project
  modified: 2026-11-29
---
사용자 요청(2026-11-29): "자랑할 수 있는 요소를 넣어. 수집도 극악으로 어려운 것도 추가하고, 여러가지 재미있는 읽을거리도 제공해. 스누라이프나 에타의 명예의 전당 글들을 활용하거나.."

## 파일
- `brag.js` window.Brag: 업적 ACH(def로 추가), 등급 TIERS(5,10,25,50,100점), 숨은 업적 hide=[힌트1,힌트2] 단계(진행 1/3, 2/3 또는 S.hint), 0.5초 tick(걷기 거리, 비 맞으며 걷기, 밤 시간, 자하연 시간, 실제 날짜, 게임 날짜, 플래그), 2초 check. 창은 탭 구조 `Brag.tab(id,label,render,order)`. 이벤트 `Brag.on("earn"|"tick"|"close")`.
- `brag-show.js` window.BragShow: 프로필 카드(1080x1350, 꾸민 모습은 임시 WebGLRenderer로 한 번 찍고 dispose), 공유는 navigator.share 파일, 안 되면 내려받기. 진열장 S.showcase → DormRoom.CAT에 `br_*` 가구 추가 후 give. 진열장 코드 `BRAG1:`+base64 JSON(읽기 전용 보기). 희귀 칭호 RT 10개를 RPGX._more.TITLES에. 오라 AURA 6종을 Custom.OPTS.fx/UNLOCK에, Custom.avatar를 감싸 남의 아바타에도 붙임. 발자국 InstancedMesh 64개 하나. Endgame.Z.trophies(랭킹 트로피)는 읽어서 보여 주기만.
- `brag-rare.js` window.BragRare: 변종 VAR 6(확률 모두 0.001 이하, aurora 0.0005). wild.js는 안 고치고 Wild.mons를 0.25초마다 보며 새 객체에 한 번 굴림(m.brRolled), 등록은 m.result==="reg". 조합 COMBO 12(조건 함수 배열, 하나 빼고 맞으면 힌트 1, 단서 글이면 2). 옥상: G.B 중 동 번호, 2층 이상, 동 번호마다 하나, 개방 시각 7+hash%15시. 24절기 TERMS(그날 300m 걷기), 열두 달 자하연.
- `brag-read.js` + `brag-read.json`(ko/en, I18N.data): posts 76(when 조건으로 해금, clue → S.clueCombo), arts 24, plaques 17(src에 출처), books 4(17장, 도서관 카드에서 하루 두 장). 주간호는 week=floor(day/7)+1, 가판대(학생회관, library, dorm 카드)에서 그 주에 집어야 모임. 1면 front()는 지난주 기록(S.wkBase)으로.
- index.html: deptshow.js 다음 줄에 네 파일. 저장 `gwanak-brag-v1` + RPGSave "brag". 테스트 `node tests/bragtest.js`.

## 콘텐츠 규칙
- 게시글은 스누라이프, 에브리타임 명예의 전당에 흔한 장르(학식 평론, 셔틀, 시험기간, 동아리 홍보, 분실물, 고양이, 수강신청, 미담, 웃픈 실수담, 괴담)만 참고해 새로 썼다. 실제 글 문장, 닉네임, 실명, 특정 가능한 사연 금지. 학생 비하, 학벌 자랑, 노래 가사, 밤샘과 나쁜 교수 농담 금지(gwanak-memes, gwanak-snupi 방침).
- 안내문은 저장소에 이미 출처가 있는 사실만(tour.js, 건물 모듈 머리 주석). 새 사실을 넣으면 src를 꼭 적는다.
- 새 문구는 `L("한국어","English")`(파일마다 const L). tests/i18ncheck.js는 이제 L 짝을 한글 검사 전에 등록하고 brag-read.json도 본다.

## 남은 일
- 함께하기에서 남의 진열장을 서버로 보는 기능은 프로토콜을 바꾸지 않으려고 코드 붙여 넣기로만 했다. 서버 공개 정보에 업적 점수를 넣으면 이름표 옆에 보일 수 있다.
- 브라우저 확인(카드 그림, 오라 위치, 휴대폰 화면)은 아직 못 했다. Node 검증만.
