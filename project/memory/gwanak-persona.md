---
name: gwanak-persona
description: 페르소나 persona.js — 학과 무작위 배정(실제 재학생 비율, 2025 통계연보), CK3식 성격 특성·스트레스·궁합, NPC 특성, 저장·API
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "학부생은 학과 선택 안 하면 학부생 구성 비율로 랜덤. 페르소나도. 성격 trait은 Crusader Kings 3 참고, 특성은 이모지로."

- 파일: `persona.js` 하나(기존 파일 안 고침). index.html에서 **npc-mind.js 뒤**(지금은 snupi.js 다음 줄, 본체 인라인 스크립트 앞). npc-mind의 talkOpen이 true를 돌려주면 안쪽 고리를 안 부르므로 persona가 바깥(나중)에 있어야 대화 카드 고리가 돈다. __g/RPGX/RPG._가 생길 때까지 0.15초마다 기다림.
- 테스트: `node tests/personatest.js --node`(node만: 분포·상반·궁합·pub), 브라우저는 `flock /tmp/pw.lock node tests/run.js tests/personatest.js /tmp/ps` (URL `?server=off&role=student&persona=1`, persona.js가 없으면 addScriptTag로 넣음).

## 학과 배정
- 자료: 「서울대학교 통계연보 2025년판」 Ⅲ.학생 1.2 대학 현황, **재학생(A)**, 자료기준일 **2025-04-01**, 합계 17,279명. https://www.snu.ac.kr/about/downloads?md=v&bbsidx=165605 (PDF는 쿠키+Referer 있어야 받아짐). snu.ac.kr/about/overview/fact의 학사과정 17,439명은 다른 기준일.
- 연건캠퍼스(간호학과 294, 의학과 501) 제외 → 관악 16,484명. 폐과·세부전공은 지금 학과에 합침(M): 역사학부=역사학부+국사+동양사+서양사, 기계공학부=기계+기계항공(기계), 항공우주=항공우주+기계항공(우주항공), 건축학과 3개 합, 정치외교 3개 합, 소비자아동 2전공, 관현악=관현악+기악(관악·현악), 피아노=피아노+기악(피아노), 작곡 3개, 물리·천문 2전공, 자유전공학부=자유전공학부(572)+학부대학 자유전공학부(129), 약학과/제약학과 학제 합. 추정치는 없음(모든 학과 실측).
- 학과 강좌가 courses.json에 따로 없는 곳(L: 공대 광역, 인문계열, 학부대학 광역, 수의예·수의, 약학계열·약학·제약)은 단과대 강좌로 시간표.
- 게임에서는 G.COURSES에 그 단과대 1·2학년(전선·전필·교양) 강좌가 있는 항목만 뽑고 비율 재분배. 학과 강좌가 있으면 학과 과목 우선 시간표(deptTT) → 단과대 전공 → 학부대학 교양.
- 결과: P.major = 학과 이름, R.dept = 학과(저장 character.dept, net.js myDept가 씀), 단과대는 Persona.me().major.college.
- 흐름: 부팅 때(첫 화면의 균등 무작위 단과대를 대체), 새내기 start 때(시간표 없음·다른 신분에서 넘어옴·학과 고른 적 없음). 수강신청 카드(#majors)에 '🎲 아무거나' 버튼. 단과대만 직접 고르면 학과는 그 단과대 안에서 비율로. rpg-ids.js 지갑이 예전 새내기 시간표를 되돌리면 그게 이김.

## 특성 (CK3 아이디어만, 대학 생활용으로 새로)
성격(상반 짝 11쌍): 😤야심찬↔🌿느긋한, 🦥게으른↔🐝부지런한, 🤝사교적↔🙈수줍은, 📚학구적↔🎉파티광, 🎲충동적↔📋계획형, 🧘차분한↔😠다혈질, 😈짓궂은↔😇다정한, 💸낭비벽↔🪙절약가, 🧭모험가↔🏠방콕러, 🌅아침형↔🦉올빼미, 😰걱정 많은↔😎태평한, 🎩예의 바른↔🗯️직설적.
취향 5개: ☕카페인 중독, 🍜먹보, 🐱고양이 집사, 🎨감성파, 🏃운동광. → 성격+취향 29개.
획득: 🐿️관악산 다람쥐(오르막 500m), 🍚학식 감별사(학식 15), 🌟관악 인싸(아는 사람 25), 🎓헌내기(Lv5).
대처(멘탈 붕괴 때 고름, 최대 2, 스트레스<30 7일이면 사라짐): 🎮게임 폐인, 🍰스트레스 폭식, 🛌잠꾸러기, 🗣️하소연 장인.
- 처음 2~3개(성격 1~2 + 취향 0~1), 상반 금지, 성격+취향 최대 4(레벨 3·6·9에 하나 더 고르기 카드, 사건은 5까지).
- 보정: fx(능력치 합 −2~+3 상한) — rpg-world `W.eq`의 **프로토타입**에 숨은 칸 `__persona`(ITEMS.__persona.fx)를 둬서 stat()의 for…in만 읽음(저장·Object.keys·'풀장비' 업적엔 안 잡힘). study(공부 시간 보정, R.cnt.study에 더함), xp(RPGX.xpMul), luck(RPGX.luck), sg(스트레스 증가 배수), talk/first(대화 호감), cash(🪙 지출 5% 환급), impulse(🎲 하루 30% 충동구매 −3,000).
- 사건 변화: 밤샘 5번→🦉(🌅 대체), 이른 아침 7번→🌅, 출석 15→🦥가🐝, 서로 다른 20명과 대화→🙈가🤝, 하루 5만 원 지출 3번→🪙가💸, 부수기 40번→🧘가😠.
- 스트레스 0~100(40 지침, 70 번아웃 직전: 공부 −15%·XP −10%·운 −0.05, 100 멘탈 붕괴 카드). 행동 EV: study attend skip talk club meal spend broke noSpend explore stale cafe noCafe lonely rest sleep night early walk smash cat quest level. 매초 __g/__rpg 카운터 차이로 감지(시간 240분+ 건너뛰면 sleep).
- 궁합: 같은 성격·취향 +10, 상반 −10(🗯️ 있으면 ×2) → 💞찰떡/🙂잘 맞음/😐무난/😬안 맞음/⚡상극. 그날 첫 대화에 Mind m.aff(없으면 n.rel) +2/+1/−1, 🤝😇🌟 +1, 🎩 첫 만남 +1.
- NPC 특성: 해시(npc-mind와 같은 hashId(name|arch|id)) + Mind의 말투 style(STYLE_TR) + arch(ARCH_TR) + 40% 취향. 대화 카드 맨 위 이모지 줄(누르면 이름), 아는 사이면 35% 첫마디 덧붙임(존댓말/반말), 같은 특성이면 Mind 기억에 "플레이어도 ☕ 카페인 중독 성격이라는 걸 알게 된 것"(Claude 대화 [기억]에 들어감), 말풍선 10%.
- 자동 테스트(navigator.webdriver)에서는 숫자 효과·큰 카드 끔(QUIET). `?persona=1`이면 켬.

## 화면·저장·API
- HUD #rpgHud .rl 안 `#psChip`(이모지+스트레스, 누르면 페르소나 카드: 다시 굴리기·직접 고르기·학과 다시 뽑기). 게임 메뉴 'char' 탭에 `.ps-sec`(MutationObserver로 #gm-body에 덧붙임). 역할 소개·상태 카드·HUD 능력치 줄에도(RPGX intro/statusHTML/statRows 체인). 휴대폰(≤760px)은 이모지만.
- 저장: RPGSave.register('persona',{collect,apply}) → ext.persona {v,traits,bg,stress,cnt,coping,calmDays,major,chosen,lvOffer,born} + localStorage `gwanak.persona.v1` 거울(net.js가 gwanak* 묶음 서버 저장).
- `window.Persona`: me(), of(npc|id), traits, roll(), set(ids)(1~3개, 상반이면 false), pub()(이모지 문자열만, 멀티 공개용), fromPub(str), stress(), stressEvent(ev,n), assignMajor({college,quiet}), card(), compat(a,b), addTrait/removeTrait, MAJOR_TABLE, MAJOR_SRC, _.pickMajor(rng,ok)/collegeShares/rollTraits/valid.
- 다음 후보: net.js 학생증·접속자 목록에 Persona.pub() 표시, 서버 저장 look에 이모지, 특성 전용 사건 카드(RPG._.EVENTS), 동료(rpg-deep) 궁합 보너스.
Related: [[gwanak-rpg]] [[npc-mind-module]] [[gwanak-jobs]]
