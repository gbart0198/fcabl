# Builds the SolidJS frontend and packages it into a Caddy image.
# The build context must be the repository root (docker-compose.yml does this)
# because the Caddy config lives at backend/Caddyfile.

FROM node:22-alpine AS build
WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

FROM caddy:2.10-alpine

COPY backend/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
