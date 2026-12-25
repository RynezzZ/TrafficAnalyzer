# syntax=docker/dockerfile:1
ARG NODE_IMAGE=node:24-alpine
FROM ${NODE_IMAGE}

ARG CYBERCHEF_SERVER_REPO=https://github.com/gchq/CyberChef-server.git
ARG CYBERCHEF_SERVER_REF=master
ARG CYBERCHEF_VERSION=11.7.0

LABEL org.opencontainers.image.source="https://github.com/RynezzZ/TrafficAnalyzer"
LABEL org.opencontainers.image.description="Version-pinned CyberChef Server for TrafficAnalyzer"
LABEL org.opencontainers.image.licenses="Apache-2.0"
LABEL org.opencontainers.image.version="${CYBERCHEF_VERSION}"
LABEL trafficanalyzer.cyberchef.version="${CYBERCHEF_VERSION}"

RUN apk add --no-cache git ca-certificates

WORKDIR /CyberChef-server
RUN git clone --depth 1 --branch "${CYBERCHEF_SERVER_REF}" "${CYBERCHEF_SERVER_REPO}" . \
    && rm -rf .git

# Install CyberChef-server's own dependencies without triggering the floating
# postinstall `npm install cyberchef`, then pin the exact CyberChef version and
# run upstream's ESM patch script explicitly.
RUN npm config set fetch-retries 5 \
    && npm config set fetch-retry-mintimeout 1000 \
    && npm config set fetch-retry-maxtimeout 10000 \
    && npm install --omit=dev --ignore-scripts --no-audit --no-fund \
    && npm install "cyberchef@${CYBERCHEF_VERSION}" --no-save --ignore-scripts --no-audit --no-fund \
    && node ./postinstall.js \
    && sleep 2 \
    && npm cache clean --force

COPY patch-server.mjs smoke-test.mjs /tmp/ta-build/
RUN node /tmp/ta-build/patch-server.mjs /CyberChef-server \
    && CYBERCHEF_EXPECTED_VERSION="${CYBERCHEF_VERSION}" node /tmp/ta-build/smoke-test.mjs \
    && rm -rf /tmp/ta-build

ENV NODE_ENV=production
ENV BODY_LIMIT=50mb
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["node", "/CyberChef-server/index.mjs"]
