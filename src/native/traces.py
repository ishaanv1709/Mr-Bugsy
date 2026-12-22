from pathlib import Path
import json,re,shutil
work=Path('/work')
app=work/'app'
reached=work/'reached'
cover=work/'coverage'
def reset():
 reached.unlink(missing_ok=True)
 if cover.exists():shutil.rmtree(cover)
def modules(tests,sensitive):
 seen=set()
 if reached.is_file():seen.update(reached.read_text(errors='ignore').splitlines())
 for trace in cover.glob('*.json'):
  if trace.stat().st_size>24000000:continue
  try:
   for module in json.loads(trace.read_text()).get('result',[]):
    if any(span.get('count',0)>0 for fn in module.get('functions',[]) for span in fn.get('ranges',[])):
     seen.add(module['url'].removeprefix('file://').split('?')[0])
  except (ValueError,KeyError):pass
 touched=[]
 for name in sorted(seen):
  item=Path(name)
  if not item.is_relative_to(app) or not item.is_file():continue
  relative=str(item.relative_to(app))
  if '..' in item.parts or tests.search(relative) or sensitive.search(relative) or re.search(r'(?:^|/)(?:tests?|specs?|__tests__|__mocks__|fixtures?|mocks?|node_modules|vendor|config|scripts|examples?|demos?|support)(?:/|$)|(?:setup|config|conftest|__init__|polyfill)\.',relative,re.I):continue
  if item.suffix in ('.js','.ts','.vue','.tsx','.jsx','.mjs','.cjs','.py','.php','.coffee'):touched.append(relative)
 return touched[:8]
