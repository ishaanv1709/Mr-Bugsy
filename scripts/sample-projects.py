"""Only retain eligible, bounded text files. No archive entries are unpacked as files."""
import io,json,pathlib,tarfile,urllib.request,sys,time
projects=json.load(open('benchmarks/automatic-19-projects.json'))
root=pathlib.Path('.migration-runs/automatic19')
root.mkdir(parents=True,exist_ok=True)
extensions=set("js mjs cjs cs java kt kts prisma jsx ts tsx json html css md mdx py rb go rs php vue svelte sql yml yaml toml txt".split())
exclude=set("node_modules .git .next dist build coverage vendor .venv .mr-bugsy".split())
def rank(p):
 return tuple((x.lower() not in ('package.json','tsconfig.json','jsconfig.json','readme.md'),x) for x in p.split('/'))
def fetch(i):
 row=projects[i]
 dest=root/(str(i)+'.json')
 if dest.exists():return
 url='https://codeload.github.com/'+row['project']+'/tar.gz/'+row['revision']
 files={}
 n=0
 with urllib.request.urlopen(url,timeout=90) as stream,tarfile.open(fileobj=stream,mode='r|gz') as archive:
  for entry in archive:
   parts=entry.name.split('/')[1:]
   if not entry.isfile() or not parts or entry.size>100000 or any(x in exclude or x in ('','..','.') or x.lower().startswith('.env') for x in parts):continue
   if pathlib.PurePosixPath(parts[-1]).suffix.lower()[1:] not in extensions:continue
   key='/'.join(parts)
   n+=1
   if len(files)>=250:
    worst=max(files,key=rank)
    if rank(worst)<=rank(key):continue
    del files[worst]
   files[key]=archive.extractfile(entry).read().decode('utf8',errors='replace')
 out={'project':row['project'],'revision':row['revision'],'truncated':n>250,'eligible':n,'files':[dict(path=p,content=files[p]) for p in sorted(files,key=rank)]}
 dest.write_text(json.dumps(out),encoding='utf8')
 print(i,row['project'],len(files),n,flush=True)
for index in map(int,sys.argv[1:] or range(len(projects))):
 for attempt in range(3):
  try:
   fetch(index)
   break
  except Exception as e:
   print(index,str(e),flush=True)
   time.sleep(3)
