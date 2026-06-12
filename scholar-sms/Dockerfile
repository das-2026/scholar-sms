# Scholar SMS — single-stage image (no native modules; uses Node's built-in SQLite)
FROM node:22-slim

WORKDIR /app

# Install dependencies first for better layer caching
COPY package*.json ./
RUN npm ci

# Build the frontend
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
# Store the SQLite database on a mounted volume so data survives redeploys
ENV DB_PATH=/data/scholar.db

VOLUME ["/data"]
EXPOSE 3000

CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
