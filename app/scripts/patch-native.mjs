// npx cap add android|ios 로 네이티브 폴더를 만든 뒤 한 번 돌린다(여러 번 돌려도 같은 결과).
//   node scripts/patch-native.mjs android   위치, 진동 권한 + GPS 필수 아님 + versionCode/versionName
//   node scripts/patch-native.mjs ios       위치 사용 이유 문구, 암호화 수출 신고 면제, 전체 화면 + 버전
// 버전은 package.json 의 version(예: 0.1.0)에서: versionName/MARKETING_VERSION = 0.1.0, versionCode/빌드 번호 = 0*10000+1*100+0 = 100
// 스토어에 올릴 때마다 package.json version 을 올리고 이 스크립트를 다시 돌린다(빌드 번호는 항상 커져야 한다).
// 카메라, 마이크, 연락처, 백그라운드 위치는 게임이 쓰지 않으므로 넣지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(APP, "package.json"), "utf8"));
const [ma, mi, pa] = pkg.version.split(".").map(x => parseInt(x, 10) || 0);
const CODE = ma * 10000 + mi * 100 + pa;
const which = process.argv.slice(2);
const want = which.length ? which : ["android", "ios"];
const edit = (f, fn) => { if (!fs.existsSync(f)) { console.log("skip (없음):", path.relative(APP, f)); return false; } const a = fs.readFileSync(f, "utf8"), b = fn(a); if (a !== b) fs.writeFileSync(f, b); console.log((a !== b ? "patched " : "ok      ") + path.relative(APP, f)); return true; };

if (want.includes("android")) {
  edit(path.join(APP, "android/app/src/main/AndroidManifest.xml"), s => {
    const add = [
      '<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />',
      '<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />',
      '<uses-permission android:name="android.permission.VIBRATE" />',
      '<uses-feature android:name="android.hardware.location.gps" android:required="false" />',
    ].filter(l => !s.includes(l.match(/name="([^"]+)"/)[1]));
    return add.length ? s.replace(/\n?<\/manifest>\s*$/, "\n    " + add.join("\n    ") + "\n</manifest>\n") : s;
  });
  edit(path.join(APP, "android/app/build.gradle"), s => s.replace(/versionCode\s+\d+/, "versionCode " + CODE).replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`));
}
if (want.includes("ios")) {
  edit(path.join(APP, "ios/App/App/Info.plist"), s => {
    const keys = {
      NSLocationWhenInUseUsageDescription: "<string>현장 모드에서 실제 캠퍼스 위치에 맞춰 캐릭터를 움직이는 데만 씁니다. Used only in Field mode to move your character with your real position on campus.</string>",
      ITSAppUsesNonExemptEncryption: "<false/>",
      UIRequiresFullScreen: "<true/>",
    };
    let add = "";
    for (const [k, v] of Object.entries(keys)) if (!s.includes(`<key>${k}</key>`)) add += `\t<key>${k}</key>\n\t${v}\n`;
    return add ? s.replace(/<\/dict>\s*<\/plist>\s*$/, add + "</dict>\n</plist>\n") : s;
  });
  edit(path.join(APP, "ios/App/App.xcodeproj/project.pbxproj"), s => s.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${pkg.version};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${CODE};`));
}
console.log(`version ${pkg.version} (build ${CODE})`);
