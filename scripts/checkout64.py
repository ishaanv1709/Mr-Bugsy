"""Fetch exact benchmark trees. Never invoke upstream scripts or install their dependencies."""
import json,sys,subprocess,pathlib,re,concurrent.futures,os
group=sys.argv[1]
assert group in ('native64','fresh65')
pins=json.loads(pathlib.Path('benchmarks/'+group+'-pins.json').read_text(encoding='utf-8-sig'))
def checkout(pair):
 i,p=pair
 assert re.fullmatch('[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+',p['project']) and re.fullmatch('[0-9a-f]{40}',p['revision'])
 out=pathlib.Path(os.environ['BUGSY_TREES'])/group/str(i)
 out.mkdir(parents=True,exist_ok=True)
 def git(*args):
  return subprocess.check_output(['git','-c','credential.helper=','-c','core.autocrlf=false','-c','core.longpaths=true','-c','core.hooksPath=/dev/null','-c','filter.lfs.smudge=','-c','filter.lfs.required=false','-c','filter.lfs.process=',*args],cwd=out,text=True).strip()
 if not (out/'.git').exists():git('init','-q')
 if not (out/'.git/HEAD').read_text().strip()==p['revision']:
  git('fetch','--quiet','--depth=1','--no-tags','https://github.com/'+p['project']+'.git',p['revision'])
  git('checkout','-q','--detach',p['revision'])
 assert git('rev-parse','HEAD')==p['revision']
 assert not git('status','--porcelain')
 print(i,p['project'],flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(checkout,enumerate(pins)))
