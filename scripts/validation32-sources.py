import json,urllib.request,tarfile,pathlib
pin=json.load(open('benchmarks/validation31-pins.json'))[2]
out=[]
with urllib.request.urlopen('https://codeload.github.com/'+pin['project']+'/tar.gz/'+pin['revision'],timeout=180) as r, tarfile.open(fileobj=r,mode='r|gz') as t:
 for f in t:
  path=f.name.partition('/')[2]
  if f.isfile() and f.size<=100000 and path.startswith(('packages/core/framework/','packages/core/utils/')) and (path.endswith('/package.json') or path.endswith('.ts') and '/__tests__/' not in path):
   out.append(dict(path=path,content=t.extractfile(f).read().decode()))
dest=pathlib.Path('.migration-runs/lib32/input.json')
dest.parent.mkdir(parents=True,exist_ok=True)
dest.write_text(json.dumps(out,ensure_ascii=True),encoding='utf8')
