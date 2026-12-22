FROM node:20-bookworm-slim AS dependencies
WORKDIR /bundle
COPY deps.json package.json
COPY deps-lock.json package-lock.json
RUN npm ci --ignore-scripts --legacy-peer-deps --no-fund --no-audit && tar czf /node2.tgz node_modules

FROM python:3.13-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates php8.2-cli php8.2-sqlite3 php8.2-xml php8.2-mbstring php8.2-curl php8.2-intl php8.2-zip && rm -rf /var/lib/apt/lists/*
WORKDIR /tools
RUN pip install --no-cache-dir --only-binary=:all: --no-compile -t /wheels 'django>=5.2,<5.3' 'pytest>=8,<9' python-dateutil celery redis dateparser && tar czf wheels.tgz -C /wheels . && rm -rf /wheels
RUN curl -fsSL https://phar.phpunit.de/phpunit-10.5.67.phar -o phpunit.phar && echo '0635a0a340df88ea3a2c4e726a0df14160fbb542550a36cbda70921dbd756f95  phpunit.phar' | sha256sum -c -
RUN curl -fsSL https://codeload.github.com/nextcloud/server/tar.gz/refs/tags/v32.0.1 -o server.gz && tar xzf server.gz --strip-components=1 --wildcards '*/lib/public/*' '*/lib/private/*' '*/tests/lib/*' && tar czf nc.tgz lib tests && rm -rf server.gz lib tests
COPY --from=dependencies /node2.tgz /tools/
COPY . /runner/
RUN sed -i 's/\r$//' /runner/*.sh
USER 65534:65534
