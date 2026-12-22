"""Stream complete pinned trees. Never extract executable files or run repository code."""
import tarfile,json,urllib.request,concurrent.futures,os,pathlib,gzip,hashlib,re,time
base=pathlib.Path(os.environ['BUGSY_FULL'])
base.mkdir(exist_ok=True,parents=True)
pins=json.load(open('benchmarks/holdout'+os.environ['BUGSY_UNSEEN']+'-pins.json' if os.getenv('BUGSY_UNSEEN') in ('42','43','45','47','49','51','53','55','57','59','61','63') else 'benchmarks/holdout37-pins.json',encoding='utf-8-sig'))
def fetch(item):
 i,p=item
 out=base/f'{i}.jsonl.gz'
 if out.exists():return
 assert re.fullmatch('[0-9a-f]{40}',p['revision'])
 url='https://codeload.github.com/'+p['project']+'/tar.gz/'+p['revision']
 for attempt in range(3):
  stats=dict(total=0,eligible=0,bytes=0,invalid=0)
  try:
   with urllib.request.urlopen(url,timeout=240) as response,tarfile.open(fileobj=response,mode='r|gz',bufsize=256*1024) as tar,gzip.open(out.with_suffix('.partial'),'wt',encoding='utf8',compresslevel=1) as index:
    for e in tar:
     if not e.isfile():continue
     stats['total']+=1
     parts=e.name.split('/')[1:]
     path='/'.join(parts)
     if not re.search(r'\.[cm]?[jt]sx?$|(?:^|/)(?:package|tsconfig[^/]*|jsconfig)\.json$',path) or path.endswith('.d.ts'):continue
     if any(x.lower() in ('','.','..','.git','node_modules','.next','.mr-bugsy') or x.startswith('.env') or '\\' in x for x in parts):continue
     if e.size>16*1024*1024:
      stats['invalid']+=1
      continue
     try:content=tar.extractfile(e).read().decode('utf8')
     except UnicodeError:
      stats['invalid']+=1
      continue
     stats['eligible']+=1
     stats['bytes']+=e.size
     index.write(json.dumps(dict(path=path,content=content),ensure_ascii=False)+'\n')
   assert stats['eligible']>0
   digest=hashlib.sha256(out.with_suffix('.partial').read_bytes()).hexdigest()
   (base/f'{i}.json').write_text(json.dumps(dict(**p,**stats,digest=digest)))
   out.with_suffix('.partial').replace(out)
   print(i,p['project'],stats,flush=True)
   return
  except Exception as e:
   print(i,str(e)[:180],flush=True)
   if attempt==2:raise
   time.sleep(4)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(fetch,enumerate(pins)))
