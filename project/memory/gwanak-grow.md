---
name: gwanak-grow
description: 성장 심화 rpg-grow.js(window.Grow) 구조, 수치, 다른 모듈과 잇는 곳, 테스트
metadata:
  type: project
  modified: 2026-11-29
---
2026-11-29 사용자 "게임 플레이 요소를 심화하도록 해보자"(퀘스트 콘텐츠는 legends 스레드가 맡음). 진단: 능력치가 레벨업 자동 상승과 장비로만 오르고 전투에만 쓰임, 잠은 언제 자도 체력 100이라 밤샘 차이 없음, 시험 단계가 공부와 무관한 상식 퀴즈, 하트가 일상 이득으로 안 이어짐, 사건 카드 결과가 운뿐, 알바가 반복해도 늘지 않음, 1주 결산 뒤 이어지는 선택 없음.

- 파일 rpg-grow.js(index.html에서 gigs.js 다음). boot는 RPGX._life, _deep, _goals(없으면 약 5초 뒤 포기) 뒤에 붙어 X를 마지막에 감싼다.
- 솜씨: Z.sk[k]={x,l}, need(l)=30+25l, 최대 10. 출처는 0.5초 감시(tick)에서 R.cnt.study(3분=1), attend(6), 걸음 100m=1, climb 5m=몸1+길0.5, RPGLife L.cnt.talk(4), met(5), desk(2), fix(10), exp(8), cook serve(1.5), dexB(6), stamps(12), Gigs.S.n 종류별(10+손재주4). 배율: 다짐 ×1.5, ♥5 인연(교수 공부, 대학원생 손재주, 새내기 말솜씨 ×1.25), 컨디션(공부 녹초 ×0.6, 상쾌 ×1.2).
- 효과: RPGX._.stat 감싸 Lv/3 능력치(저장값 W.stats는 그대로라 이중 계산 없음, rpg-world 내부 stat 표시엔 안 보임), 도서관 공부 +3%/단계(R.cnt.study 가산), 몸 평지 체력 환급 3%/단계, 길눈 오르막 5%/단계, 손재주 알바 수입 4%/단계(Balance gig), 말솜씨 약속 우정 8%/단계.
- 사건 선택지: EXTRA[id]=[솜씨,단계,문구,fn] 19개, RPG._.EVENTS의 ch를 getter로 바꿔 조건 맞으면 '🔓 …' 추가, 모자라면 카드에 '🔒' 귀띔(setTimeout 0).
- 컨디션: 시간이 240분 넘게 뛰어 7.8~8.5시에 내리면 잠(잠든 시각 = 뛰기 전 시각), 함께하기(__mclock)는 밤에 기숙사에서 체력이 85 미만에서 100으로. 12시 이후 잠=상쾌, 2시 전 보통, 5시 전 피곤, 그 뒤 녹초. 22시간 안 자면 녹초. X.xpMul에 곱함.
- 약속: Z.appt {id,name,arch,kind,day,h0,h1,b}. 장소 안(건물) 또는 반경(버들골 점). 건물 카드에 '🤝 만나기', 카드가 닫혀 있으면 바로 장면. 놓치면 RPGLife.addFr −25.
- 시험: 새내기, 교환학생, 금요일(wd 4) 10~18시 G.LECTS 건물 카드. 점수 = 40 + 주간 공부/6(≤25) + 출석×3(≤15) − 결석×3 + 공부 솜씨×2.5 + 지능×0.8 + 컨디션(−12/−5/0/+5) + 시드 운(Balance salt, ±5). 학점 변화 A+ +0.12 ~ F −0.1, RPGLife.semNow가 exam/exam2면 ×2. 시험 안 보고 주를 넘기면 −0.03(그 주 금요일 전에 시작했을 때만).
- 회고: day≥7이고 wk()>revW면 R.queue로 카드. 다짐한 솜씨가 올랐으면 Balance daily 60xp.
- 테스트: tests/growtest.js(솜씨와 지능, 걷기, 선택지, 컨디션, 약속, 시험, 회고, 저장 왕복).
Related: [[gwanak-rpg]] [[gwanak-balance]] [[gwanak-goals]]
