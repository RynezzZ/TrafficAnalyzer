# TrafficAnalyzer CyberChef Server Prebuilt Images

Version-pinned Docker images for [TrafficAnalyzer](https://github.com/RynezzZ/TrafficAnalyzer), matching the bundled CyberChef Web versions (`10.19.4` classic `<=11.0` and `11.7.0` latest `>=11.1`).

## Differences from upstream `gchq/CyberChef-server`

1. Pins the exact `cyberchef` npm package version at build time (`10.19.4` on Node 20 Alpine, `11.7.0` on Node 24 Alpine) so recipes and server versions never drift unexpectedly.
2. Raises Express JSON / URL-encoded body size limits via `BODY_LIMIT` (default `50mb`) to handle large HTTP payloads.
3. Adds a lightweight read-only `GET /version` endpoint returning the exact `cyberchef_version` and `body_limit`.
4. Includes a build-time AES Decrypt smoke test and container `HEALTHCHECK`.

## Local Build Example

```bash
# Classic <=11.0 (v10.19.4)
docker build \
  --build-arg NODE_IMAGE=node:20-alpine \
  --build-arg CYBERCHEF_VERSION=10.19.4 \
  -t ghcr.io/rynezzz/trafficanalyzer-cyberchef-server:10.19.4 \
  docker/cyberchef-server

# Latest >=11.1 (v11.7.0)
docker build \
  --build-arg NODE_IMAGE=node:24-alpine \
  --build-arg CYBERCHEF_VERSION=11.7.0 \
  -t ghcr.io/rynezzz/trafficanalyzer-cyberchef-server:11.7.0 \
  docker/cyberchef-server
```
