# Ein Image, ein Prozess: die API liefert auch das gebaute Frontend (CLIENT_DIR).
# Erreichbar nur im Tailnet ueber den Tailscale-Sidecar (compose.yaml, docs/architektur.md 13).
FROM node:22-slim AS build
WORKDIR /app
COPY . .
RUN npm ci && npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8000 CLIENT_DIR=/app/apps/web/dist
COPY --from=build /app /app
USER node
CMD ["node", "apps/api/dist/server.js"]
