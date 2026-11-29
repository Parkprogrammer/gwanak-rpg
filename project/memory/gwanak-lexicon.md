---
name: gwanak-lexicon
description: 관악어 사전·서울대 상징 모듈 lexicon.js 구조, 사실 출처, 주의점
metadata:
  type: project
  modified: 2026-11-29
---
Youngjae 2026-11-29: "서울대의 상징 및 재미 요소들을 잘 넣으면 좋겠다. 잘 모르는 사람도 재미있을 수 있도록." → lexicon.js (collect.js 다음 로드).

- 목적: 안에서만 통하는 말·상징이 나올 때마다 뜻과 '왜 웃긴지'를 한 줄로 풀어 주고 모으게 한다. memes.js(인터넷 유행어 사전)와는 다르다: 이쪽은 학교 말과 상징.
- W = [id, 낱말, 뜻, 한마디, 조건 함수] 42개. 1초마다 아직 없는 낱말의 조건을 보고 한 번에 하나씩만 실는다. 낱말 추가는 한 줄.
- 상징 사실 출처(2026-11-29 확인): snu.ac.kr/about/symbol/ui(정장 = 월계관 + 펜과 횃불 + 책 'VERITAS LUX MEA' + 교문 심볼, 짙은 파란색, 교색 5가지), 서울대 안내 가이드북(교목 느티나무 = 너그러움, 교조 백학), 70주년 사진집(1975년 진입로의 느티나무).
- 교화는 공식 안내에서 확인하지 못해 넣지 않았다. 교가는 작사·작곡자 실명과 가사 때문에 넣지 않았다.
- 정장은 상표 등록된 상징: 게임에 그림을 그리지 않고 글로만 설명한다(사전 카드에도 그렇게 적어 둠). 조각은 파란 판 모양의 표식일 뿐이다.
- 백학: 하루 한 번 낮 8~18시 사이 무작위 시각에 16초 동안 하늘을 지나간다. 메시는 지나가면 dispose.
- 광클의 9시: 기숙사·도서관 건물 카드의 버튼. 경험치는 하루 첫 판만(balance.js 취지와 맞춤).
- window.Lexicon {S, W, book, wordCard, clickGame, craneStart, restTree, find, frame, EMB, TREE, learn}. 저장 gwanak-lexicon-v1.
- 테스트: tests/lexicontest.js (7/7, 2026-11-29 한 번 돌림).
- 다음 후보: 낱말을 NPC 대사 속에서 눌러 바로 뜻 보기, 영어판 낱말 풀이(외국인에게 특히 쓸모), 단과대별 은어, HUD 버튼이 많아져 수첩류를 하나로 묶기.
Related: [[gwanak-collect]] [[gwanak-explore]]
