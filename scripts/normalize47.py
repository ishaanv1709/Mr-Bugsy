"""Make matching LF-delimited inputs for versions with different JSONL readers."""
from pathlib import Path
import gzip, json, os, hashlib
root=Path(os.environ['BUGSY_FULL'])
dest=root/'normalized'
dest.mkdir(exist_ok=True)
for i in range(10):
    source=root/f'{i}.jsonl.gz'
    out=dest/source.name
    meta=json.loads((root/f'{i}.json').read_bytes())
    assert hashlib.sha256(source.read_bytes()).hexdigest()==meta['digest']
    count=0
    with gzip.open(source,'rb') as raw, gzip.GzipFile(str(out),'wb',mtime=0,compresslevel=1) as normalized:
        for record in raw:
            escaped=record.replace('\u2028'.encode(),b'\\u2028').replace('\u2029'.encode(),b'\\u2029')
            assert json.loads(escaped)==json.loads(record)
            count+=1
            normalized.write(escaped)
    assert count==meta['eligible']
    meta['digest']=hashlib.sha256(out.read_bytes()).hexdigest()
    (dest/f'{i}.json').write_text(json.dumps(meta))
