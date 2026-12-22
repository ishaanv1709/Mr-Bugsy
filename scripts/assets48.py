"""Supplement a pinned JS/TS index with small imported JSON data, at the same revision."""
import pathlib,os,re,posixpath,json,gzip,urllib.request,hashlib,sys
root=pathlib.Path(os.environ['BUGSY_FULL'])
dest=root/'assets48'
dest.mkdir(exist_ok=True)
for index in sys.argv[1:]:
 meta=json.loads((root/f'{index}.json').read_text())
 source=root/f'{index}.jsonl.gz'
 assert hashlib.sha256(source.read_bytes()).hexdigest()==meta['digest']
 files=[json.loads(line) for line in gzip.open(source)]
 paths={f['path'] for f in files}
 refs={posixpath.normpath(posixpath.join(posixpath.dirname(f['path']),rel)) for f in files for rel in re.findall(r"""\bfrom\s*['"](\.{1,2}/[\w./-]+\.json)['"]""",f['content'])}
 for path in sorted(refs-paths):
  if path.startswith(('../','/')) or re.search(r'secret|credential|private|token|password|lock\.json',path,re.I):continue
  url='https://raw.githubusercontent.com/'+meta['project']+'/'+meta['revision']+'/'+path
  with urllib.request.urlopen(url,timeout=60) as response:raw=response.read(262145)
  assert len(raw)<=262144
  json.loads(raw)
  files.append(dict(path=path,content=raw.decode()))
  meta['bytes']+=len(raw)
  print(path,len(raw))
 target=dest/source.name
 with gzip.GzipFile(filename=str(target),mode='wb',mtime=0) as out:
  for f in files:out.write(json.dumps(f,ensure_ascii=False).encode()+b'\n')
 meta.update(eligible=len(files),digest=hashlib.sha256(target.read_bytes()).hexdigest())
 (dest/f'{index}.json').write_text(json.dumps(meta))
