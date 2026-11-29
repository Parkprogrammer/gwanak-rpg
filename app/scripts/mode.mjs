// 앱이 무엇을 여는지 바꾼다.
//   node scripts/mode.mjs bundle   www 폴더(앱 안에 넣은 게임)를 연다. 스토어 제출용, 오프라인에서도 혼자 하기 가능. 기본값
//   node scripts/mode.mjs remote   GitHub Pages 주소를 바로 연다. 빌드 없이 최신 게임이 보여서 시험용으로 편하다
//                                  (스토어 심사에서 "웹사이트 포장"으로 거절될 위험이 커서 제출용으로는 쓰지 않는다)
// 바꾼 뒤 npm run sync
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const F = path.join(APP, "capacitor.config.json");
const URL_ = process.env.SNU_URL || "https://yj-yu.github.io/gwanak-rpg/";
const mode = process.argv[2];
const c = JSON.parse(fs.readFileSync(F, "utf8"));
if (mode === "remote") c.server = { url: URL_, cleartext: false, allowNavigation: [new URL(URL_).hostname] };
else if (mode === "bundle") delete c.server;
else { console.log("usage: node scripts/mode.mjs remote|bundle  (now: " + (c.server && c.server.url ? "remote " + c.server.url : "bundle") + ")"); process.exit(1); }
fs.writeFileSync(F, JSON.stringify(c, null, 2) + "\n");
console.log("mode:", mode, c.server ? c.server.url : "www/");
