"""Keep prior inputs byte-identical and append direct src-root imports from the same commit."""
import pathlib,json,tarfile,urllib.request,hashlib,re,sys
base=pathlib.Path('.migration-runs')
out=base/'dependencies25'
out.mkdir(exist_ok=True)
for i,pin in enumerate(json.load(open('benchmarks/scenario24-pins.json'))):
 data=json.loads((base/'scenario24'/f'{i}.json').read_text(encoding='utf8'))
 assert data['revision']==pin['revision'] and data['project']==pin['project']
 seen={f['path'] for f in data['files']}
 wanted=set()
 score={}
 tests={}
 for f in data['files']:
  k=re.sub(r'\.(spec|test)\.[cm]?[jt]sx?$','',f['path'])
  if k!=f['path']:tests[k]=f['content'].count('expect(')
 for f in data['files']:
  if '/src/' not in f['path']:continue
  for spec in re.findall(r"""(?:from\s*|require\(\s*)['"]([a-zA-Z][a-zA-Z0-9_./-]*/[a-zA-Z0-9_./-]+)['"]""",f['content']):
   if any(part in ('','.','..') or part.startswith('.') for part in spec.split('/')):continue
   stem=f['path'].rsplit('/src/',1)[0]+'/src/'+re.sub(r'\.js$','',spec)
   for suffix in ('.ts','.tsx','.js','.jsx','/index.ts','/index.tsx'):
    if stem+suffix not in seen:
     wanted.add(stem+suffix)
     priority=tests.get(f['path'].rsplit('.',1)[0],0)
     score[stem+suffix]=max(score.get(stem+suffix,0),priority)
 more={}
 if wanted:
  url='https://codeload.github.com/'+pin['project']+'/tar.gz/'+pin['revision']
  with urllib.request.urlopen(url,timeout=240) as stream,tarfile.open(fileobj=stream,mode='r|gz') as tar:
   for ent in tar:
    name=ent.name.partition('/')[2]
    if not ent.isfile() or ent.size>384000 or len(name)>155 or name not in wanted or 'node_modules' in name.split('/'):continue
    try:more[name]=tar.extractfile(ent).read().decode()
    except UnicodeError:pass
 print(len(more),'available direct imports',flush=True)
 data['originalCount']=len(data['files'])
 for name in sorted(more,key=lambda p:(-score[p],p))[:80]:
  data['files'].append({'path':name,'content':more[name]})
 (out/f'{i}.json').write_text(json.dumps(data),encoding='utf8')
 print(i,pin['project'],data['originalCount'],len(data['files']),flush=True)
