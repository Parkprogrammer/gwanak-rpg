---
name: gwanak-do-split-plan
description: 채널별 Durable Object 분할 설계안(구현 안 함). 캐릭터와 세이브는 campus DO에 그대로, 실시간만 Room DO로. 이전 순서와 비용 함정
metadata:
  type: project
  modified: 2026-11-29T12:00:00.000Z
---
# 채널별 DO 분할 설계안 (2026-11-29, 설계만, 구현하지 않음)

지금: DO 하나(`idFromName("campus")`, 클래스 `Campus`)가 캐릭터, 세이브, 건의함, 신고, 포스트잇, 공동 목표와 실시간(위치, 채팅, 이모트, 보스)을 다 맡는다. 채널은 그 안의 논리 구분(40명 x 30).

## 언제 할까 (먼저 볼 것)
- Workers Paid에서 실행 시간은 DO마다 128MB로 계산한다. DO 하나가 한 달 내내 깨어 있어도 약 33만 GB-s라 포함량(40만) 안이다. **방을 30개로 나누고 그 방들이 다 깨어 있으면 약 1000만 GB-s, 한 달 100달러가 넘는다.** 그래서 분할은 비용을 줄이려는 일이 아니라, DO 하나의 CPU가 모자랄 때(동시 접속 200명 넘게 걸어 다닐 때, /health의 pstat.ms가 크게 늘 때) 하는 일이다.
- 지금 쓸 수 있는 신호: `/health`의 `pstat`(깨어난 뒤 받은 위치 수 in, 보낸 묶음 수 out, 묶음 횟수 fl, 묶음 처리 ms).

## 나누는 방식
- `Campus`(그대로, 이름, 클래스, 키 형식 모두 안 바꿈): 계정과 저장의 유일한 주인. 키 `c:`, `s:`, `sg:`, `meta:*`, `ev:goal`, `ev:marks`, `ev:meetup`, `rate:*`. 로그인, 입학, 저장, 쪽지, 하트, 신고, 운영(/admin), 건의, 공동 목표, 번개 모임.
- 새 클래스 `Room`(`idFromName("ch:" + n)`): 채널 하나의 실시간만. 위치 묶음(flushP), 채팅, 이모트, 공동 보스 체력, 최근 채팅. 저장하는 것은 `ev:boss`, `ev:chat` 정도(잃어도 되는 것). Room은 깨어날 때 캐릭터 5000명을 읽지 않으니 가볍다(지금 campus는 깨어나 첫 메시지 때 init()으로 c:를 다 읽는다).
- 연결: 클라이언트는 소켓 하나만 연다. `/ws?ch=n`을 워커가 Room으로 보낸다. hello(토큰)는 Room이 DO RPC로 `campus.auth(tok)`를 불러 확인하고 공개 정보와 세이브를 받아 welcome을 만든다. save, note, like, report, rename 같은 계정 일은 Room이 `campus.<op>(id, m)`로 넘기고 답을 그대로 돌려준다. 위치, 채팅은 campus를 깨우지 않는다.
- 전체에 알릴 일(공지, join/leave, char 갱신, goalDone, meetup): campus가 접속 중인 방 목록(`rooms: Map(ch -> n)`)을 들고 있다가 각 방에 RPC `room.bcast(msg)`. 방은 들어오고 나갈 때 `campus.presence(ch, id, on)`을 부른다(채널 인원, 같은 캐릭터 중복 접속 정리 kicked도 campus가 판단해 이전 방에 `room.kick(id)`).
- 채널 옮기기: 클라이언트가 소켓을 닫고 다른 `?ch=`로 다시 연다(지금 switchChannel이 이미 다시 붙는 방식이라 바뀌는 게 적다).
- RPC도 요청 1건으로 센다. 그래서 계정 일만 넘기고 위치는 절대 campus로 보내지 않는다.

## 이전 순서 (데이터를 옮기지 않는 것이 핵심)
1. 백업: /admin에 `export` op(c:, s: 전체를 JSON으로 내려받기)를 먼저 넣고 받아 둔다. 저장소에는 올리지 않는다(개인정보).
2. wrangler.toml에 `[[migrations]] tag = "v2"  new_sqlite_classes = ["Room"]`를 **덧붙이기만** 한다. v1 줄은 그대로, `deleted_classes`, `renamed_classes`는 절대 쓰지 않는다(Campus 저장소가 지워지거나 옮겨진다).
3. 서버 배포: campus는 지금 경로(`/ws` 하나로 모두)를 그대로 받으면서, Room 경로(`/room?ch=`)와 campus RPC 메서드를 새로 연다. 이 단계에서는 아무도 Room을 쓰지 않는다. servertest, sleeptest, wstest를 그대로 통과해야 한다.
4. 클라이언트 v5: welcome에 `rooms: 1`이 오면 다음 접속부터 `/room?ch=`로 붙는다. 옛 클라이언트(v3, v4)는 계속 campus에서 논다.
5. 섞여 있는 동안: 같은 채널의 옛 클라이언트(campus)와 새 클라이언트(Room)가 서로 보여야 한다. campus가 그 채널의 옛 연결 위치를 모아 1초에 한 번 `room.legacy(list)`로 넘기고, Room은 반대로 새 연결 위치를 campus에 넘긴다(묶음 하나씩이라 요청은 초당 2건 이하). 1~2주 뒤 옛 연결이 거의 없으면 campus는 v4 이하에게 `{t:"err", code:"update"}`로 새로 고침을 권하고 다리를 끈다.
6. campus에서 실시간 코드를 지우는 것은 맨 마지막. 키는 그대로라 되돌리기(클라이언트를 v4로 되돌리기)만으로 원래대로 돌아간다.

## 함정
- campus의 `ev:chat`, `ev:bosses`는 채널별 값이 한 키에 들어 있다. Room으로 옮길 때 복사하지 말고 그냥 새로 시작한다(잃어도 되는 값).
- 같은 캐릭터가 두 방에 동시에 붙는 경합: campus.presence가 순서를 정한다(await 사이에 다른 hello가 끼지 않게 campus 쪽에서 한 번에 처리).
- 방이 잠들었다 깨면 연결 상태는 serializeAttachment에서 되살린다(지금 Campus와 같은 방식). 방에도 setInterval 금지.
- 비용: 방이 늘수록 실행 시간이 늘어난다(위 "언제 할까"). 사람이 없는 방은 금방 잠들게 알람을 걸지 않는다.

Related: [[gwanak-multiplayer]]
