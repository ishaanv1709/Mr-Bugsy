"""Pin before download. Keep up to 250 text files, prioritizing local product test pairs."""
import concurrent.futures,hashlib,json,os,pathlib,posixpath,re,tarfile,time,urllib.request
import sys
final='--holdout37' in sys.argv
last=final or '--holdout35' in sys.argv
holdout=last or '--holdout' in sys.argv
validation='--validation' in sys.argv
fresh=holdout or validation or '--fresh' in sys.argv
pins=json.load(open('benchmarks/holdout37-pins.json' if final else 'benchmarks/holdout35-pins.json' if last else 'benchmarks/holdout33-pins.json' if holdout else 'benchmarks/validation31-pins.json' if validation else 'benchmarks/final28-pins.json' if fresh else 'benchmarks/unseen-pins.json'))
base=pathlib.Path(os.environ['BUGSY_SAMPLES'] if holdout else '.migration-runs/validation31' if validation else '.migration-runs/final28' if fresh else '.migration-runs/recheck21')
base.mkdir(exist_ok=True,parents=True)
def sample(i):
 p=pins[i]
 out=base/f'{i}.json'
 if out.exists():return
 assert re.fullmatch('[0-9a-f]{40}',p['revision'])
 url='https://codeload.github.com/'+p['project']+'/tar.gz/'+p['revision']
 sources={}
 with urllib.request.urlopen(url,timeout=360) as stream,tarfile.open(fileobj=stream,mode='r|gz') as tar:
  for e in tar:
   parts=e.name.split('/')[1:]
   if not e.isfile() or not parts or e.size>100000 or any(x.lower() in ('','..','.','.git','node_modules','build','dist','coverage','vendor','.next','.mr-bugsy') or x.lower().startswith('.env') or re.search(r'[\\:*?"<>|\x00-\x1f]|[. ]$',x) for x in parts):continue
   path='/'.join(parts)
   if len(path)>155 or not re.search(r'\.(?:[cm]?[jt]sx?)$|(?:^|/)(?:package|tsconfig|jsconfig)\.json$',path) or path.endswith('.d.ts'):continue
   raw=tar.extractfile(e).read()
   try: sources[path]=raw.decode()
   except UnicodeError:pass
 def key(path):return hashlib.sha256(path.encode()).hexdigest()
 def priority(path):
  return (not re.search(r'format|amount|currency|utils?|helpers?|price|budget|quantity|billing|date|time|duration|slug|pagination|validat|calculat|limit|discount|retry|invoice|total|display|parse',path,re.I),key(path))
 chosen={}
 def add(path):
  if len(chosen)<250 and path in sources:chosen[path]=sources[path]
 for x in ['package.json','tsconfig.json','jsconfig.json']:add(x)
 tests=[x for x in sources if re.search(r'\.(test|spec)\.[jt]sx?$|(?:^|/)(?:__tests__|tests?)/',x) and re.search(r'\b(?:expect|assert|t\.is)\b',sources[x])]
 for path in sorted(tests,key=priority):
  if len(chosen)>=200:break
  targets=[]
  for spec in re.findall(r"""(?:from\s*|require\(\s*)['"](\.[^'"]+)['"]""",sources[path]):
   stem=posixpath.normpath(posixpath.join(posixpath.dirname(path),spec))
   for root in (stem,re.sub(r'\.js$','',stem),stem+'/index'):
    for suffix in ('','.ts','.js','.tsx','.jsx','.mjs'):
     if root+suffix in sources:targets.append(root+suffix)
  if targets:
   add(path)
   for t in targets[:8]:add(t)
 for path in sorted(sources,key=priority):
  if len(chosen)>=250:break
  if not re.search(r'\.(test|spec)\.|/(tests?|__tests__)/',path):add(path)
 if not fresh:
  old=json.load(open('.migration-runs/unseen20/'+str(i)+'.json'))
  assert old['revision']==p['revision']
  chosen={x['path']:x['content'] for x in old['files']}
 primary=list(chosen)
 for path in sorted(sources,key=lambda k:(len(sources[k]),key(k))):
  if len(chosen)>=370:break
  if path.endswith(('.tsx','.jsx')) and not re.search(r'(?:test|spec)\.',path) and re.search(r'\{\s*(?:(?:props|item)\.)?(?:label|text|title|children|description|name|message|value)\s*\}',sources[path]) and re.search(r'<[a-z]+[ >\n]',sources[path]):chosen[path]=sources[path]
 queue=list(chosen)
 for path in queue:
  if len(chosen)>=600:break
  for spec in re.findall(r"""(?:from\s*|require\(\s*)['"]([^'"]+)['"]""",chosen[path]):
   if not spec.startswith(('.', '@/','~/','@')):continue
   roots=[]
   if spec.startswith('.'):roots=[posixpath.normpath(posixpath.join(posixpath.dirname(path),spec))]
   elif spec.startswith(('@/','~/')):
    d=path.split('/')[:-1]
    for j in range(len(d),-1,-1):
     roots.extend(['/'.join(d[:j]+[spec[2:]]),'/'.join(d[:j]+['src',spec[2:]])])
   else:
    bits=spec.split('/')
    if len(bits)>1:roots=['packages/'+bits[1]+'/'+x+'/'.join(bits[2:]) for x in ('','src/')]
   target=next((root+ext for root in roots for root in (root,re.sub(r'\.js$','',root)) for ext in ('','.ts','.tsx','.js','.jsx','/index.ts','/index.tsx','/index.js') if root+ext in sources),None)
   if target and target not in chosen and len(chosen)<600:
    chosen[target]=sources[target]
    queue.append(target)
 obj={**p,'primary':len(primary),'eligible':len(sources),'files':[{'path':k,'content':v} for k,v in chosen.items()]}
 out.with_suffix('.pending').write_text(json.dumps(obj),encoding='utf8')
 out.with_suffix('.pending').replace(out)
 print(i,p['project'],len(chosen),len(sources),flush=True)
def run(i):
 for n in range(3):
  try:return sample(i)
  except Exception as e:
   print(i,str(e)[:150],flush=True)
   if n==2:raise
   time.sleep(4)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:list(ex.map(run,range(len(pins))))
