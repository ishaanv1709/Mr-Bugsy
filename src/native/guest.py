"""Run only upstream functional tests inside the offline workspace."""
import json, os, pathlib, re, subprocess, sys, shutil, xml.etree.ElementTree as ET
from pathlib import Path
import gzip,base64
source=Path('/work/in')
source.mkdir()
with gzip.GzipFile(fileobj=sys.stdin.buffer) as stream:
 for line in stream:
  name,data=json.loads(line)
  if not name or name.startswith('/') or any(part in ('','.','..') for part in name.split('/')):raise ValueError('invalid source')
  dest=source/name
  dest.parent.mkdir(parents=True,exist_ok=True)
  dest.write_bytes(base64.b64decode(data,validate=True))
work=Path('/work')
os.chdir(work)
app=work/'app'
sensitive=re.compile(r'auth|password|secret|credential|cookie|session|permission|security|access|inject|xss|csrf|exploit|jailbreak|jwt|token|crypt|webhook|login|signup|role|admin|account|saml|oauth|attack|sanitize|traversal|sso\b|keypair|private_key|credential|proxy',re.I)
tests=re.compile(r'(?:^|/)(?:test_[^/]+\.py|[^/]+_test\.py|[^/]+(?:\.test|\.spec)\.[cm]?[jt]sx?|[^/]+Test\.php|[^/]+\.spec\.coffee|__tests__/[^/]+\.[cm]?[jt]sx?)$')
allowed={'.js','.jsx','.ts','.tsx','.mjs','.cjs','.vue','.json','.py','.css','.scss','.html','.svg','.php','.xml','.txt','.md','.yaml','.yml','.coffee','.rb','.svelte','.snap','.jpg','.jpeg'}
skip={'node_modules','vendor','.git','__pycache__','dist','build','coverage','.next','.venv','venv','target','bower_components'}
def discover():
 candidates=[]
 size=0
 app.mkdir()
 for root,dirs,names in os.walk(source):
  dirs[:]=sorted(d for d in dirs if not d.startswith('.') and d not in skip and not Path(root,d).is_symlink())
  for name in sorted(names):
   src=Path(root,name)
   rel=src.relative_to(source)
   if src.is_symlink() or not src.is_file() or src.suffix.lower() not in allowed or name.startswith('.') or re.search('secret|credentials|private.key|^env[.-]',name,re.I) or src.stat().st_size>3000000:continue
   size+=src.stat().st_size
   if size>340000000:raise ValueError('source budget')
   dest=app/rel
   dest.parent.mkdir(exist_ok=True,parents=True)
   shutil.copyfile(src,dest)
   if not tests.search(str(rel)) or sensitive.search(str(rel)):continue
   text=dest.read_text(errors='ignore')
   if any(sensitive.search(line) for line in text.splitlines() if re.match(r'^(?:def test|test\(|it\(|describe\(|class |(?:public )?function test)',line.strip())) or not re.search(r'\b(?:expect|assert\w*|toEqual|should)\b',text):continue
   runner='mocha' if name.endswith('.spec.coffee') and dest.with_name(name.replace('.spec.coffee','.coffee')).exists() else 'node' if 'node:test' in text else 'vitest' if re.search(r"""['"]vitest['"]""",text) else 'pytest' if name.endswith('.py') else 'phpunit' if name.endswith('Test.php') else None
   if not runner or re.search(r'(?:^|/)(?:configtest|vendor|node_modules)/',str(rel)):continue
   if re.search(r'(?i)\b(?:access control|password reset|unauthori[sz]ed|sign in|authenticat\w*|authori[sz]ation|csrf|xss|permission[s]?|attack|credential[s]?|session[s]?|vulnerabilit\w*)\b',text):continue
   if runner=='pytest' and ('frappe.' in text or 'django.test import TestCase' in text):continue
   if runner not in ('phpunit','mocha') and not re.search(r'\b(?:import|require|from)\b',text):continue
   score=len(re.findall(r'^(?:from|import) ',text,re.M))
   if re.search(r'diff|node|calendar|menu|cart|store|utils?|format|helpers?|display|date|filter|price|render|draft|parser|transact|weight|route|list|label|order|calcul|optimistic',name,re.I):score-=10
   if runner in ('vitest','node'):score-=11
   if '/libs/' in '/'+str(rel) or '/third_party/' in '/'+str(rel):continue
   if '/store/' in str(rel):score-=20
   if '/Command/' in str(rel) or '/Listeners/' in str(rel):score+=20
   if name.lower().startswith(('app.', 'index.')):score-=5
   if '/Command/' in str(rel):score+=12
   if runner=='phpunit' and 'extends TestCase' in text:score-=8
   if 'PHPUnit\\Framework\\TestCase' in text and 'Test\\TestCase' not in text:score-=8
   if runner=='mocha' and name.endswith('.service.spec.coffee'):score+=len(text)//300-20
   if 'shallowMount' in text or 'mount(' in text:score-=3
   if re.search(r'fixture|e2e|integration|controller|/api/|\.ee\.',str(rel),re.I):score+=16
   candidates.append((score,str(rel),runner))
 return sorted(candidates)
def suite(path,runner):
 f=app/path
 root=next((p for p in f.parents if p==app or (p/'package.json').is_file()),app)
 if runner in ('pytest','phpunit'):root=app
 import traces
 traces.reset()
 report=work/'report.xml'
 report.unlink(missing_ok=True)
 env=dict(os.environ,HOME='/tmp',NODE_V8_COVERAGE='/work/coverage',CI='true',TZ='UTC',PYTHONPATH=str(root)+':'+str(root/'src')+':/work/wheels',PYTHONDONTWRITEBYTECODE='1',PYTEST_DISABLE_PLUGIN_AUTOLOAD='1',PATH='/work/node_modules/node-linux-x64/bin:'+os.environ['PATH'])
 rel='./'+str(f.relative_to(root))
 if runner=='mocha':cmd=['node','/work/coffee.cjs',rel]
 elif runner=='phpunit':
  cmd=['sh','/runner/php.sh','--do-not-cache-result','--no-configuration','--bootstrap','/runner/bootstrap.php','--log-junit',str(report),rel]
 elif runner=='node':cmd=['node','--test','--test-reporter=junit','--test-reporter-destination='+str(report),rel]
 elif runner=='vitest':
  env['BUGSY_SRC']=str(root/'src')
  cmd=['node','/work/node_modules/vitest/vitest.mjs','run','--config','/work/isolated.mjs','--maxWorkers=1','--minWorkers=1','--reporter=junit','--outputFile='+str(report),rel]
 else:
  cmd=['python','-c','import runpy;runpy.run_path("/runner/python_suite.py",run_name="__main__")','--noconftest','--rootdir=.', '-c','/dev/null','--junitxml='+str(report),rel]
 result=dict(file=path,runner=runner,passed=0,failed=0,skipped=0,examples=[])
 try:
  proc=subprocess.run(cmd,cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=25)
  log=proc.stdout.decode(errors='replace')
  if report.exists() and report.stat().st_size<4000000:
   tree=ET.parse(report)
   for case in tree.iter('testcase'):
    if case.find('skipped') is not None:result['skipped']+=1
    elif case.find('error') is not None:log+=ET.tostring(case,encoding='unicode')
    elif case.find('failure') is not None:
     log+=ET.tostring(case,encoding='unicode')
     result['failed']+=1
    elif runner=='phpunit' and case.get('assertions')=='0':result['skipped']+=1
    else:
     result['passed']+=1
     title=case.get('name','').strip()
     if len(result['examples'])<3 and re.fullmatch(r'[a-zA-Z][a-zA-Z0-9 _.,():/-]{2,135}',title) and not sensitive.search(title):
      result['examples'].append(title)
  result['modules']=traces.modules(tests,sensitive)
  if proc.returncode or not result['passed'] or result['failed']:
   if os.getenv('BUGSY_DIAGNOSTICS')=='1':
    print(path,log[-1000:],file=sys.stderr)
   result['reason']='Skipped or no completed tests' if not proc.returncode else 'Runner or suite failed. Reproduce with project setup.'
   if proc.returncode or result['failed']:
    result['passed']=0
    error=re.search(r"(?:No module named |Cannot find (?:module|package) |Failed to resolve import |Class |Interface )['\"]([\w@./\\-]{1,96})['\"]",log)
    if error: result['reason']='Missing dependency or class: '+error.group(1)
    elif 'settings' in log or 'AppRegistryNotReady' in log:result['reason']='Application framework setup required'
  elif not result['modules']:
   result['reason']='No application module observed'
   result['passed']=0
 except (OSError,ET.ParseError,subprocess.TimeoutExpired):result['passed']=0;result['reason']='Runner unavailable, timed out or returned incomplete XML'
 return result
candidates=discover()
limit=int(os.getenv('BUGSY_LIMIT','6'))
rows=[suite(p,r) for _,p,r in candidates[:limit]]
print(json.dumps(dict(candidates=len(candidates),rows=rows)))
