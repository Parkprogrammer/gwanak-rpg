// 공동 보스, 레벨 신뢰 문제를 막는 server/world.js 제안 패치 (코디네이터가 적용).
// tests/balancetest.js가 임시 사본에 적용해 '지금 vs 패치' 피해 몫을 비교한다. 단독 실행: node tests/balance-server-patch.js server/world.js > /tmp/world_patched.js
// 바꾸는 것
//  1) hit: 클라이언트가 보낸 피해 m.d를 믿지 않고 서버가 계산(4 + Lv/3(Lv 30까지) + 결정적 0~4).
//     연결(탭)별이 아니라 캐릭터별 450ms 간격, 보스 장소 60m 밖이면 무시, 여럿이 싸울 때 한 사람 몫은 체력의 25%까지.
//  2) save: 클라이언트가 보내는 레벨을 그대로 믿지 않고 '레벨 은행'(4분에 1씩, 최대 5)만큼만 올림 → 순위, 보스 피해 조작 방지.
//  3) BOSS_XZ: 보스 장소 좌표(클라이언트 net.js place()와 같은 값).
const PATCHES=spots=>[
 ['const SPOTS = ["중앙도서관", "학생회관", "자하연", "버들골", "정문", "잔디광장", "공대 폭포", "관악사"];',
  'const SPOTS = ["중앙도서관", "학생회관", "자하연", "버들골", "정문", "잔디광장", "공대 폭포", "관악사"];\n'+
  '// 공동 보스 장소 좌표(net.js place()와 같은 값, 미터). 서버가 피해 판정 때 거리를 본다\n'+
  'const BOSS_XZ = '+JSON.stringify(spots||{})+';'],
 ['    if (!this.rate(conn, "hit", 280)) return;\n    const d = num(m.d, 1, 40, 5) | 0;\n',
  '    // 피해는 서버가 정한다(m.d 무시): 캐릭터당(탭 여러 개 합산) 450ms에 한 번, 보스 60m 안, Lv은 30까지만, 여럿이면 한 사람 몫은 체력의 25%까지\n'+
  '    const t = now(); b.lastHit = b.lastHit || {}; b.hitN = b.hitN || {};\n'+
  '    if (t - (b.lastHit[me.id] || 0) < 450) return; b.lastHit[me.id] = t;\n'+
  '    const sp = BOSS_XZ[b.spot]; if (sp && Math.hypot(conn.st.x - sp[0], conn.st.z - sp[1]) > 60) return;\n'+
  '    const hn = b.hitN[me.id] = (b.hitN[me.id] || 0) + 1, hlv = Math.max(1, Math.min(30, me.lv | 0));\n'+
  '    const share = this.onlineCount(ch) <= 1 ? b.max : Math.max(40, Math.ceil(b.max * 0.25));\n'+
  '    const d = Math.min(4 + Math.floor(hlv / 3) + hash(b.id + ":" + me.id + ":" + hn) % 5, share - (b.hit[me.id] || 0));\n'+
  '    if (d <= 0) return;\n'],
 ['    c.lv = num(p.level ?? p.lv, 1, 999, c.lv) | 0; c.title = clampStr(p.title, 20);',
  '    { // 레벨은 은행만큼만 오른다(4분에 1, 최대 5). 내려가는 건(새 판) 그대로, 총장은 예외\n'+
  '      const want = num(p.level ?? p.lv, 1, 999, c.lv) | 0, prev = c.lv || 1, tl = now();\n'+
  '      c.lvBank = Math.min(5, (c.lvBank ?? 3) + (tl - (c.lvT || tl)) / 240e3); c.lvT = tl;\n'+
  '      const up = Math.max(0, Math.min(want - prev, Math.floor(c.lvBank)));\n'+
  '      c.lv = want <= prev || DEBUG_ROLES.has(c.role) ? want : prev + up; c.lvBank -= up; }\n'+
  '    c.title = clampStr(p.title, 20);']];
function apply(src,spots){let s=src;for(const [a,b] of PATCHES(spots)){if(!s.includes(a))throw new Error('패치 기준 문자열 없음: '+a.slice(0,60));s=s.replace(a,b);}return s;}
module.exports={PATCHES,apply};
if(require.main===module){const fs=require('fs');process.stdout.write(apply(fs.readFileSync(process.argv[2],'utf8'),process.argv[3]?JSON.parse(process.argv[3]):{}));}
