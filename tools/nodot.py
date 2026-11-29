import re,subprocess,sys,os
os.chdir(sys.argv[1])
files=subprocess.check_output(['git','ls-files']).decode().split('\n')
skip=re.compile(r"^(tools/nodot\.py|CLAUDE\.md|three\.min\.js|gltf-loader\.js|models/|project/|HANDOFF\.md|CLAUDE\.md|campus\.json|courses\.json|photos/|suggestions/|.*\.(png|jpg|glb|bin|ico|webp))")
EV=['4·19','6·15','5·18','3·1','6·25','8·15','6·10','6·29']
tot=0
for f in files:
    if not f or skip.match(f) or not os.path.isfile(f): continue
    try: s=open(f,encoding='utf-8').read()
    except: continue
    if '·' not in s: continue
    o=s
    for i,e in enumerate(EV): s=s.replace(e,f'\x00{i}\x00')
    s=re.sub(r'[ \t]*·[ \t]*', ', ', s)
    s=s.replace(', ,', ',')
    for i,e in enumerate(EV): s=s.replace(f'\x00{i}\x00',e)
    if s!=o:
        tot+=o.count('·')-s.count('·'); open(f,'w',encoding='utf-8').write(s)
print('replaced',tot)
