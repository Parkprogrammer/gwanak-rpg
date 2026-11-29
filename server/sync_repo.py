"""prototype3d(게임)와 server/를 공개 저장소 폴더로 복사한다.
사용: python3 sync_repo.py /home/user/gwanak-rpg
저장소 쪽 config.js, README.md, .github/ 는 건드리지 않는다."""
import os, shutil, sys
SRC = "/mnt/project-files/prototype3d"
SRV = "/mnt/project-files/server"
DST = sys.argv[1] if len(sys.argv) > 1 else "/home/user/gwanak-rpg"
SKIP_GAME = {"config.js", "server", ".github", ".git", "README.md", "HANDOFF.md", ".gitignore", ".nojekyll", "project", "LICENSE-NOTES.md"}
KEEP = SKIP_GAME
def copytree(a, b, skip=lambda n: False):
    os.makedirs(b, exist_ok=True)
    for n in os.listdir(a):
        if skip(n): continue
        s, d = os.path.join(a, n), os.path.join(b, n)
        if os.path.isdir(s): copytree(s, d)
        else: shutil.copy2(s, d)
# 게임에서 사라진 파일은 저장소에서도 지운다(KEEP 제외)
for n in os.listdir(DST):
    if n in KEEP: continue
    if not os.path.exists(os.path.join(SRC, n)) or n.startswith("_"):
        p = os.path.join(DST, n); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
copytree(SRC, DST, lambda n: n in SKIP_GAME or n.startswith("_"))
if not os.path.exists(os.path.join(DST, "config.js")): shutil.copy2(os.path.join(SRC, "config.js"), os.path.join(DST, "config.js"))
copytree(SRV, os.path.join(DST, "server"), lambda n: n in ("node_modules", "sync_repo.py") or n.startswith("data.json"))
# 프로젝트 자료(데이터 파이프라인, 옛 2D 프로토타입, 프롬프트 기록)
for sub in ("data", "prototype"):
    src = os.path.join("/mnt/project-files", sub)
    if os.path.isdir(src): copytree(src, os.path.join(DST, "project", sub))
open(os.path.join(DST, ".nojekyll"), "w").close()
print("synced", DST)
