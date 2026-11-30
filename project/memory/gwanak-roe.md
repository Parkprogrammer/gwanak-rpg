# 관악산 노루와 노루 점핑 (2026-11-30)

사용자: "노루도 추가해. 관악 마운틴 노루 점핑 관련 퀘스트도 넣고." 이어서 출처(실화), 노루 요정 요청.
- 2026-11-30 사용자 결정: "선배를 직접 지칭하게 하진 말고, 비하가 될 수 있으니, 그냥 선택지로 보여준다거나 퀘스트로 각색하자 재미있게", "시인 같은 퀘스트로 하면 좋을거같긴 한데".
  → '노루 jumping 선배' NPC 삭제. 어떤 인물도 그 답을 한 당사자나 아는 사람으로 그리지 않는다. 세 표현은 면접 재현의 선택지와 시구 후보로만.
    지어낸 떠돌이 '직역 시인'(일화와 무관)과 함께 시를 짓는 퀘스트로 각색.

## 실화
- 서울신문 2019-05-20 칼럼(경향신문 1981-01-29 인용): 1981년 서울대 입시 면접에서 한국어 문장을 영어로 말해 보라는 질문.
  '관악산에 노루가 뛰논다' → "Kwanak mountain 노루 jumping", '법대 교수' → "teacher of 법대", '너는 참아 다오' → "you need no energy".
  면접은 형식적이었고 면접으로 떨어진 사례는 없었다. '그 시절 면접에서 전해지는 이야기'로만 소개하고 특정 인물은 언급하지 않는다(면접관, 직역 시인은 지어낸 인물).
- 영어판에도 세 표현은 원문 그대로 둔다. tests/i18ncheck.js 의 KEEP_KO 가 이 표현을 번역 누락으로 세지 않는다.

## 파일
- critters.js 6) 노루: InstancedMesh 5개(몸통, 다리 2/마리, 머리, 귀, 뿔), 재질 ROEMAT 하나(정점 tint 속성으로 털색만 instanceColor를 받음).
  자리: 공대 계곡길, 자운암 능선 숲 가장자리(N(4)), 버들골 가장자리(N(2), 새벽, 해 질 녘만). 활동량 actLevel(시각). 흰 노루 날마다 3%(?roe=white 늘).
  달리기 30m, 걷기 8m 안이면 달아남, 15m 안 3초 가만히면 4m까지. Critters.roe.guideOn/goTo/guideOff(안내 노루, 목록 맨 끝), 'gwanak:roe' 이벤트.
- roe-jump.js(window.RoeJump, ?roejump=0): 코스 PTS(공대계곡길 숲길 161m, 찻길에서 15m+), 통나무 7, 개울 3(징검돌 지름 1.8m, 물 틈 1.2m), 체크포인트 2.
  점프 Space/J/🦌 버튼, 체력 2, JT 0.62초 JH 1m(약한 점프 0.42초 0.5m). 시간은 배속 반영. 깃발 roe_trust, roe_course 를 Legends.S.flags 에 세우고 자체 저장에도 남긴다.
  타임 어택 Scores 'deer_jump'(낮을수록), 하루 보너스 Balance 'roejump'.
  'you need no energy!': 노루와 친해질 때, 체크포인트에서 체력 60 아래면 노루 머리 위 말풍선 + 체력 +12(하루 5번). 법대 앞 게시판 쪽지(이스터에그 roe_lawnote, 'teacher of 법대').
  직역 시인 NPC(계곡길 입구, 6단계엔 전망 바위). 시: 첫 줄 rp1*, 둘째 줄 rp2*(전설 선택지 깃발), 코스 장면 두 줄(S.mid: 개울에 빠졌는지, 통나무에 걸렸는지), 마지막 줄 rp3*.
  다 풀면 낭독 카드, BenchPoem.S.poems(시첩)와 회상 카드 end에 저장.
- legends/p30-roe-jumping.json: 전설 roe_jump(실화 각색) 7단계(포스터, 면접 질문 셋, 시인의 첫 줄, 노루와 눈 맞추기, 전망 바위 시 완성), 칭호는 질문 1의 웃긴 답을 고를 때만.
  이스터에그 roe_seen, roe_white, roe_lawnote(코드에서 Legends.egg로만), 잡담.
- wild.js 노루 요정 f_roe(lg roe_jump, 요정 21종, tests/wildtest.js 숫자 21).
- cosmetics.js roeband(모자), trhoof(발자국, 발자국 목록 맨 끝이라 look.acc 번호 유지), 둘 다 quest:"roe_jump".
- photocontest.js 주제 roe_deer(ctx.roes, Critters.roe.visible()). 주제 수가 19가 되어 주간 주제 순서가 한 번 바뀌었다.
- 테스트: tests/roejumptest.js(Node, 코스 공정성 탐색), tests/roeshot.js(화면).
