/* 배포 설정. 공개 사이트에서는 멀티플레이 서버 주소를 여기에 적는다(예: "wss://gwanak-world.<계정>.workers.dev/ws").
   비워 두면 혼자 하기. 주소창에 ?server=... 를 붙여 바꿀 수도 있다. */
window.GWANAK_SERVER = window.GWANAK_SERVER || "wss://gwanak-world.youngjae4yu.workers.dev/ws";
/* 총장(디버그 캐릭터) 비밀번호 확인용 해시(혼자 하기일 때만 씀, 원문은 저장소에 없음). 멀티에서는 서버가 확인한다. */
window.GWANAK_PRESIDENT = window.GWANAK_PRESIDENT || { salt: "6284e567e0a0a1a9976a43a4", it: 100000, h: "ad8bf5ce30a29c431e771a040e0ed99613071423e8f86aac65e2deafcabbbaa2" };
