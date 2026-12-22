import sys
import django.conf
import pytest
from pathlib import Path
django.conf.settings.configure(USE_TZ=True, INSTALLED_APPS=[], DATABASES={})
seen=set()
def record(frame,event,arg):
 if event=='call' and frame.f_code.co_name!='<module>' and frame.f_code.co_filename.startswith('/work/app/'):
  seen.add(frame.f_code.co_filename)
sys.setprofile(record)
status=pytest.main(sys.argv[1:])
sys.setprofile(None)
Path('/work/reached').write_text('\n'.join(seen))
sys.exit(status)
