FROM node:22-bookworm AS dependencies

WORKDIR /usr/app
COPY package.json package-lock.json ./
# SQLite is bundled with Node; no native addon, source build, or header download.
RUN npm ci --omit=dev

FROM node:22-bookworm-slim AS runtime

LABEL org.opencontainers.image.licenses="AGPL-3.0-or-later"
LABEL org.opencontainers.image.source="https://github.com/TheTexta/discord-shoot-manager"
LABEL traefik.enable="false"

ENV NODE_ENV=production
WORKDIR /usr/app
RUN apt-get update && apt-get install -y --no-install-recommends sqlite3 \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p config && chown node:node config
COPY --from=dependencies /usr/app/node_modules ./node_modules
COPY --chown=node:node package.json package-lock.json ui-text.json LICENSE ./
COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node examples ./examples

USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 CMD ["node", "scripts/check-health.js"]
CMD ["node", "src/app/index.js"]
