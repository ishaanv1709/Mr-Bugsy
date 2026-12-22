set -eu
cd /work
mkdir wheels nc
tar xzf /tools/wheels.tgz -C wheels
tar xzf /tools/node2.tgz
tar xzf /tools/nc.tgz -C nc
if [ -f /tools/php.tgz ]; then
 mkdir php
 tar xzf /tools/php.tgz -C php
fi
cp /runner/isolated.mjs /runner/coffee.cjs /runner/trace.mjs .
exec python /runner/guest.py
