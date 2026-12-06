// 통합 3D 스켈레탈 캐릭터(campus-avatar.js) 브라우저 회귀 테스트
// 실행: node tests/run.js tests/avatar-browser.js <출력폴더>
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/index.html';
const OUT = process.argv[3] || '.';
const results = [];
const ok = (n, c, i = '') => results.push([c ? 'PASS' : 'FAIL', n, i]);

(async () => {
  let b;
  try {
    b = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    });
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));

    await p.goto(URL + '?role=skip&server=off&avatarspin=0', { waitUntil: 'commit' });
    await p.waitForFunction(
      () => window.__g && window.ASSETS && ASSETS.ready && window.CampusAvatar && CampusAvatar.status === 'ready' && document.getElementById('loading').hidden,
      null,
      { timeout: 120000 }
    );
    await p.evaluate(() => {
      __g.closeCard && __g.closeCard();
      try { GameMenu.hideTitle && GameMenu.hideTitle(); GameMenu.resume && GameMenu.resume(); } catch (e) {}
    });
    await p.waitForTimeout(1200);

    const boot = await p.evaluate(() => ({
      status: CampusAvatar.status,
      skinCount: CampusAvatar.skinCount,
      attached: CampusAvatar.attached,
      classicHidden: __g.P.obj.userData.model?.visible === false,
      clip: CampusAvatar.clip,
      parts: CampusAvatar.parts.length,
      presets: CampusAvatar.presets.length
    }));
    ok('초기 3D 스켈레탈 아바타 로딩 및 부착', boot.status === 'ready' && boot.skinCount > 0 && boot.attached && boot.classicHidden, JSON.stringify(boot));

    // 주변 NPC 장착 및 예산 준수 확인
    await p.waitForTimeout(1500);
    const crowd = await p.evaluate(() => ({
      count: CampusAvatar.dressed.length,
      kinds: [...new Set(CampusAvatar.dressed.map(d => d.kind))]
    }));
    ok('주변 NPC 스켈레탈 장착 및 예산(<=28) 준수', crowd.count <= 28, JSON.stringify(crowd));

    // 걷기 애니메이션 전환 확인
    await p.keyboard.down('KeyW');
    await p.waitForTimeout(650);
    const walkClip = await p.evaluate(() => CampusAvatar.clip);
    await p.keyboard.up('KeyW');
    await p.waitForTimeout(300);
    ok('걷기 입력 시 애니메이션 전환', walkClip === 'Walk' || walkClip === 'Run', String(walkClip));

    // 3D 아바타 옷장 열기, 여성 + 과잠 + 저장 + 새로고침 유지
    await p.evaluate(() => CampusAvatar.open());
    await p.waitForSelector('#avatar-wardrobe[open]', { timeout: 10000 });
    await p.waitForTimeout(500);
    await p.screenshot({ path: OUT + '/avatar-wardrobe.png' });
    const genderBtn = p.locator('#avatar-wardrobe .aw-chip', { hasText: /여성|Female/ }).first();
    await genderBtn.click();
    await p.waitForTimeout(400);
    const varsityBtn = p.locator('#avatar-wardrobe .aw-chip', { hasText: /서울대 과잠|SNU jacket/ }).first();
    await varsityBtn.click();
    await p.waitForTimeout(300);
    await p.click('#avatar-wardrobe .aw-ok');
    await p.waitForFunction(() => !document.querySelector('#avatar-wardrobe[open]'), null, { timeout: 15000 });

    const saved = await p.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem('etaverse.avatar.v1') || 'null');
      const net = CampusAvatar.netLook();
      const dec = net ? CampusAvatar.decode([net.av1, net.av2, net.av3].filter(Boolean)) : null;
      return { raw, net, decBody: dec?.body, decVarsity: dec?.varsity };
    });
    ok('옷장 변경 및 통합 저장키(etaverse.avatar.v1) 저장', saved.raw?.body === 'f' && saved.raw?.varsity === true, JSON.stringify(saved.raw));
    ok('멀티플레이 look 인코딩/디코딩 왕복', !!(saved.net?.av1 && saved.decBody === 'f' && saved.decVarsity === true), JSON.stringify(saved.net));

    // 비인간 역할(고양이) 전환 시 스켈레탈 분리 & 복귀 시 재부착
    const catCheck = await p.evaluate(() => {
      ASSETS.setPlayerLook('cat');
      return new Promise(res => setTimeout(() => {
        const asCat = { attached: CampusAvatar.attached, catVisible: __g.P.obj.userData.model?.visible === true };
        ASSETS.setPlayerLook('fresh');
        setTimeout(() => {
          const asHuman = { attached: CampusAvatar.attached, humanClassicHidden: __g.P.obj.userData.model?.visible === false };
          res({ asCat, asHuman });
        }, 250);
      }, 250));
    });
    ok('고양이 역할 전환/복귀 호환', !catCheck.asCat.attached && catCheck.asCat.catVisible && catCheck.asHuman.attached && catCheck.asHuman.humanClassicHidden, JSON.stringify(catCheck));

    // 새로고침 후 저장 외형 유지 확인
    await p.reload({ waitUntil: 'commit' });
    await p.waitForFunction(
      () => window.CampusAvatar && CampusAvatar.status === 'ready' && document.getElementById('loading').hidden,
      null,
      { timeout: 120000 }
    );
    const reloaded = await p.evaluate(() => ({ body: CampusAvatar.profile?.body, varsity: CampusAvatar.profile?.varsity, skinCount: CampusAvatar.skinCount }));
    ok('새로고침 후 외형 유지', reloaded.body === 'f' && reloaded.varsity === true && reloaded.skinCount > 0, JSON.stringify(reloaded));
    await p.screenshot({ path: OUT + '/avatar-world.png' });

    // ?avatar=classic 폴백 확인
    const p2 = await ctx.newPage();
    p2.on('pageerror', e => errs.push('pageerror2: ' + e.message));
    await p2.goto(URL + '?role=skip&server=off&avatar=classic', { waitUntil: 'commit' });
    await p2.waitForFunction(() => window.CampusAvatar && window.ASSETS && ASSETS.ready && document.getElementById('loading').hidden, null, { timeout: 120000 });
    const classicRes = await p2.evaluate(() => ({ status: CampusAvatar.status, modelVisible: __g.P.obj.userData.model?.visible === true }));
    ok('?avatar=classic 폴백 유지', classicRes.status === 'classic' && classicRes.modelVisible, JSON.stringify(classicRes));

    ok('콘솔 페이지 에러 없음', errs.length === 0, errs.slice(0, 5).join(' | '));
  } catch (e) {
    ok('실행', false, e.message);
  } finally {
    if (b) await b.close();
  }
  for (const r of results) console.log(r.join('  '));
  const f = results.filter(r => r[0] === 'FAIL').length;
  console.log(f ? `${f} FAIL` : 'ALL PASS');
  process.exit(f ? 1 : 0);
})();
