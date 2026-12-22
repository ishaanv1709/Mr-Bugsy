set -eu
if test -f /work/php/usr/bin/php8.2; then
  export LD_LIBRARY_PATH=/work/php/usr/lib/x86_64-linux-gnu:/work/php/lib/x86_64-linux-gnu
  exec /work/php/usr/bin/php8.2 -n -d extension_dir=/work/php/usr/lib/php/20220829 -d extension=mbstring -d extension=dom -d extension=xml -d extension=xmlwriter -d extension=xmlreader -d extension=simplexml -d extension=tokenizer -d extension=ctype -d extension=exif -d extension=phar -d extension=iconv -d extension=posix -d extension=pdo -d extension=pdo_sqlite /tools/phpunit.phar "$@"
fi
exec php /tools/phpunit.phar "$@"
