# Image de DEV partagée par le front et le back (monorepo npm workspaces).
# Contexte de build = racine du repo (un seul package-lock.json).
FROM node:24-bookworm-slim

RUN npm install -g npm@11.21.3

RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copie des manifests seuls d'abord => cache Docker tant que les deps ne changent pas
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN npm ci

COPY . .

CMD ["npm", "run", "dev:frontend"]
