# obscura (Apache-2.0) fixado no código conferido em 02/01/2027; nunca "latest" sem conferir
FROM rust:1-bookworm AS obscura
RUN apt-get update && apt-get install -y --no-install-recommends clang cmake && git init /o && cd /o \
 && git fetch --depth 1 https://github.com/h4ckf0r0day/obscura 5bafa46a8b52a0f55f7bc8b6fc79463decd2dfdd && git checkout FETCH_HEAD \
 && cargo build --release --locked -p obscura-cli --bin obscura
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=obscura /o/target/release/obscura /usr/local/bin/obscura
COPY servidor.mjs /app/servidor.mjs
USER node
ENV PORT=8080
CMD ["node", "/app/servidor.mjs"]
