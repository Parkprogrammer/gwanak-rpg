#!/bin/bash
# usage: merge.sh <wt> <msgfile>
cd "$1" || exit 1
git add -A
if git log -1 --format=%s | grep -q '^wip'; then git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q --amend -F "$2"; else git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -F "$2"; fi
git fetch -q origin main
git -c user.name=Claude -c user.email=noreply@anthropic.com rebase origin/main >/dev/null 2>&1
while [ -d .git/rebase-merge ] || [ -d "$(git rev-parse --git-path rebase-merge)" ]; do
  U=$(git diff --name-only --diff-filter=U)
  [ -z "$U" ] && { GIT_EDITOR=true git -c user.name=Claude -c user.email=noreply@anthropic.com rebase --continue >/dev/null 2>&1 || break; continue; }
  echo "CONFLICT: $U"
  if echo "$U" | grep -qE "\.js$|^index\.html$"; then echo "JS/HTML CONFLICT - manual (keep both sides carefully, no duplicate lines)"; exit 3; fi
  python3 - $U <<'P'
import re,sys
for f in sys.argv[1:]:
    s=open(f).read()
    s=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',lambda m:m.group(1)+m.group(2),s,flags=re.S)
    open(f,'w').write(s)
P
  git add -A; GIT_EDITOR=true git -c user.name=Claude -c user.email=noreply@anthropic.com rebase --continue >/dev/null 2>&1
done
for f in $(git diff --name-only origin/main HEAD -- '*.js'); do [ -f "$f" ] && { node -e "new Function(require('fs').readFileSync('$f','utf8'))" 2>/dev/null || echo "SYNTAX BAD $f"; }; done
for f in $(git diff --name-only origin/main HEAD -- '*.json'); do [ -f "$f" ] && { python3 -c "import json;json.load(open('$f'))" 2>/dev/null || echo "JSON BAD $f"; }; done
